"""Read official price catalogs. No inference requests, keys or paid services."""
import concurrent.futures
import hashlib
import json
import os
import re
import sys
import tempfile
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from decimal import Decimal
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SNAPSHOT = ROOT / "lib/image-market-snapshot.json"
SIZES = {"nano-banana-pro": ("1K", "2K", "4K"), "nano-banana-2": ("0.5K", "1K", "2K", "4K"),
         "nano-banana-2.1": ("1K", "2K", "4K"), "nano-banana": ("1K",), "seedream-5.5": ("1K", "1.5K", "2K")}
BOTH = ["studio", "api"]
GPT_MODELS = {f"gpt-image-{version}-{tier}": f"GPT Image {version} {tier.title()}"
              for version in ("2.5","2.6") for tier in ("sunburst","flare")}
SIZES.update({model: ("1K","2K","4K") for model in GPT_MODELS})
SIZES.update({"flux": ("1K",), "nano-banana-2-lite": ("1K",)})


def request(url, body=None, headers=None):
    headers = {"User-Agent": "EsquissePricing/0.1", **(headers or {})}
    if body is not None:
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, headers=headers, data=json.dumps(body).encode() if body is not None else None)
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=20) as response:
                return response.read().decode()
        except urllib.error.HTTPError as error:
            if attempt == 2 or error.code not in (408, 429, 500, 502, 503, 504):
                raise
            delay = error.headers.get("Retry-After")
            if delay and (not delay.isdigit() or int(delay) > 15):
                raise
            time.sleep(int(delay) if delay else 2**attempt)
        except (urllib.error.URLError, TimeoutError, ConnectionError):
            if attempt == 2:
                raise
            time.sleep(2**attempt)


def quote(model, size, channels, url, evidence, *, usd=None, display=None, terms):
    amount = Decimal(str(usd)) if usd is not None else None
    if amount is not None and (not amount.is_finite() or amount <= 0):
        raise ValueError("Invalid unit price")
    return dict(model=model, size=size, channels=channels, url=url, evidence=evidence,
                cents=float(amount * 100) if amount is not None else None, display=display, terms=terms)


class PriceTables(HTMLParser):
    """Keep row and cell boundaries so a price cannot spill into a different plan."""
    def __init__(self, html):
        super().__init__()
        self.tables = []
        self.table = self.row = self.cell = None
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        if tag == "table":
            self.table = []
            self.tables.append(self.table)
        elif tag == "tr" and self.table is not None:
            self.row = []
            self.table.append(self.row)
        elif tag in ("td", "th") and self.row is not None:
            self.cell = []

    def handle_data(self, data):
        if self.cell is not None:
            self.cell.append(data)

    def handle_endtag(self, tag):
        if tag in ("td", "th") and self.cell is not None:
            self.row.append(" ".join(" ".join(self.cell).split()))
            self.cell = None
        elif tag == "tr":
            self.row = None
        elif tag == "table":
            self.table = None


class PageText(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.hidden = False
        self.parts = []
        self.feed(html)
        self.text = " ".join(" ".join(self.parts).split())

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style"):
            self.hidden = True

    def handle_endtag(self, tag):
        if tag in ("script", "style"):
            self.hidden = False

    def handle_data(self, data):
        if not self.hidden:
            self.parts.append(data)


def annual_option(name, monthly_usd, allowance, units_per_image):
    price, units, charge = (Decimal(str(n).replace(",", "")) for n in (monthly_usd, allowance, units_per_image))
    if not all(n.is_finite() and n > 0 for n in (price, units, charge)):
        raise ValueError("Invalid subscription allowance or cost")
    return dict(name=name, monthlyUsd=float(price), imageCents=float(100 * price * charge / units))


def plan_quote(model, size, url, evidence, options, terms):
    options = sorted(options, key=lambda p: (p["monthlyUsd"], p["imageCents"], p["name"]))
    if not options or len({p["name"] for p in options}) != len(options):
        raise ValueError("Missing or duplicate subscription tiers")
    entry = options[0]
    row = quote(model, size, ["studio"], url, evidence, terms=terms + " Annual billing, full monthly allowance used. Excluded from the pay-per-use average.")
    return {**row, "plan":entry["name"] + " · annual", "planCents":entry["imageCents"], "planOptions":options}


def sume():
    url = "https://api.sume.com/v1/open/catalog"
    for model in json.loads(request(url))["data"]["models"]:
        key = model["id"]
        if model.get("name") in GPT_MODELS.values():
            candidate = model["name"].lower().replace(" ", "-")
            if key not in (candidate, candidate.removesuffix("-flare")):
                continue
            key = candidate
        if key not in SIZES or model["kind"] != "image":
            continue
        caps, pricing = model["capabilities"], model["pricing"]
        if not caps["text_to_image"] or "1:1" not in caps["aspect_ratios"] or pricing["unit"] != "image" or pricing["currency"] != "USD":
            continue
        for option in pricing["options"]:
            size = option.get("resolution")
            matches = option.get("quality") == "medium" if key in GPT_MODELS else option["label"] == size
            if key == "nano-banana" and size is None and option["label"] == "per image":
                size, matches = "1K", True
            if matches and size in SIZES[key]:
                yield quote(key, size, BOTH, url, option, usd=Decimal(option["usd_micros"]) / 1000000,
                            terms=("Medium quality. " if key in GPT_MODELS else "") + "Standard metered workspace rate. Studio and API spend the same USD balance.")


def kie():
    url = "https://api.kie.ai/client/v1/model-pricing/page"
    for query in ("banana", "gpt-image", "seedream 5.5"):
        data = json.loads(request(url, {"pageNum": 1, "pageSize": 100, "modelDescription": query}))["data"]
        if data["total"] != len(data["records"]):
            raise ValueError("Incomplete price list")
        for record in data["records"]:
            if record["interfaceType"] != "image":
                continue
            label = record["modelDescription"].lower()
            token = re.fullmatch(r"gpt-image-2-6-(sunburst|flare), text-to-image / image-to-image, image output",label)
            if token and record["creditUnit"] == "per million tokens":
                model = "gpt-image-2.6-" + token[1]
                for size in SIZES[model]:
                    yield quote(model,size,BOTH,record["anchor"],record,display="Token-based",
                                terms=f"Image output costs ${record['usdPrice']} per million tokens. Input is billed separately.")
                continue
            if record["creditUnit"] != "per image":
                continue
            gpt = re.fullmatch(r"gpt-image-2-5-(sunburst|flare), text-to-image, (1k|2k|4k)",label)
            if gpt:
                yield quote("gpt-image-2.5-"+gpt[1],gpt[2].upper(),BOTH,record["anchor"],record,
                            display=f"${record['usdPrice']} / image", terms="Kie publishes a flat resolution rate. The quality setting for this endpoint is unspecified, so it is excluded from the Medium average.")
                continue
            banana = re.fullmatch(r"google nano banana (pro|2), (1/2k|1k|2k|4k)", label)
            newer = re.fullmatch(r"nano-banana-2-(1|lite), (1k|2k|4k)",label)
            seedream = re.fullmatch(r"seedream 5\.5, text to image, (1k|1\.5k|2k)", label)
            if banana:
                model = "nano-banana-" + banana[1]
                sizes = ("1K", "2K") if banana[2] == "1/2k" else (banana[2].upper(),)
            elif newer:
                model = "nano-banana-2.1" if newer[1] == "1" else "nano-banana-2-lite"
                sizes = (newer[2].upper(),)
            elif seedream:
                model, sizes = "seedream-5.5", (seedream[1].upper(),)
            elif label == "google nano banana, text-to-image":
                model, sizes = "nano-banana", ("1K",)
            else:
                continue
            for size in sizes:
                evidence = {k: record[k] for k in ("modelDescription", "creditPrice", "creditUnit", "usdPrice")}
                yield quote(model, size, BOTH, "https://kie.ai/pricing", evidence, usd=record["usdPrice"],
                            terms=f'{record["creditPrice"]} credits per image at the published USD rate. Playground and API use Kie credits.')


def higgsfield_annual_plans():
    url = "https://higgsfield.ai/pricing.md"
    page = request(url)
    catalog = re.search(r"^## Individual plans\s*\n(.*?)(?=^## )", page, re.M | re.S)
    if not catalog or "| Plan | Credits per month | Monthly billing | Annual billing |" not in catalog[1]:
        raise ValueError("Individual plan table changed")
    plans = []
    for line in catalog[1].splitlines():
        if not line.startswith("| ") or line.startswith(("| Plan |", "| ---", "| Free |")):
            continue
        name, credits, _, annual = [c.strip() for c in line.strip("|").split("|")]
        price = re.fullmatch(r"\$(\d+(?:\.\d+)?)/mo, billed \$([\d,.]+) yearly(?: \([^)]*\))?", annual)
        if not price or Decimal(price[1])*12 != Decimal(price[2].replace(",","")):
            raise ValueError("Annual total or billing basis changed for " + name)
        section = re.search(r"^### " + re.escape(name) + r", annual billing\s*\n(.*?)(?=^### |^## |\Z)", page, re.M | re.S)
        if not section:
            raise ValueError("Missing plan benefits for " + name)
        plans.append((name, credits, price[1], line, section[1]))
    return plans


def higgsfield():
    url = "https://higgsfield.ai/pricing.md"
    plans = higgsfield_annual_plans()
    rates_url = "https://geo.higgsfield.ai/blog/recommended/where-to-use-nano-banana"
    seed_url = "https://geo.higgsfield.ai/blog/recommended/best-platform-to-access-seedream-5-8f9c59"
    seed_tables = PriceTables(request(seed_url)).tables
    credit_table, = [t for t in seed_tables if t and t[0][:3] == ["Version","Resolution","Credits per image"]]
    limits, = [t for t in seed_tables if t and t[0][0] == "2K images"]
    eligible, = [r for r in limits if r[0].startswith("Seedream 5.5 (")]
    tiers = {heading.split(",")[0] for heading, quota in zip(limits[0][1:],eligible[1:],strict=True) if quota.replace(",","").isdigit()}
    for size in SIZES["seedream-5.5"]:
        rate, = [r for r in credit_table if r[0]=="Seedream 5.5" and size in r[1].split(" or ")]
        options = [annual_option(f"{name} ({credits} credits)", price, credits, rate[2])
                   for name, credits, price, _, _ in plans if name in tiers]
        terms = f"{rate[2]} credits per image. The model guide confirms access on the listed tiers."
        row = plan_quote("seedream-5.5",size,seed_url,[rate,limits[0],eligible,[p[3] for p in plans if p[0] in tiers]],options,terms)
        yield {**row,"planUrl":url}
    tables = PriceTables(request(rates_url)).tables
    table, = [t for t in tables if t and t[0] == ["Version", "1K", "2K", "4K"]]
    for label, model in (("Nano Banana Pro","nano-banana-pro"), ("Nano Banana","nano-banana"),
                         ("Nano Banana 2.1","nano-banana-2.1"), ("Nano Banana 2","nano-banana-2"),
                         ("Nano Banana 2 Lite","nano-banana-2-lite")):
        rate, = [r for r in table if len(r)==4 and r[0]==label]
        for size, cell in zip(table[0][1:], rate[1:]):
            if size not in SIZES[model]:
                continue
            charge = re.fullmatch(r"(\d+(?:\.\d+)?) credits?", cell)
            if not charge:
                raise ValueError("Unrecognized credit rate for " + label)
            options, evidence = [], [url, rate]
            for name, credits, price, line, benefits in plans:
                mention = re.search(r"^- " + re.escape(label) + r" \((?:No unlimited|Unlimited|\dK, \d+-day unlimited)\)[^\n]*$", benefits, re.M)
                if not mention:
                    continue
                title = f"{name} ({credits} credits)"
                options.append(annual_option(title, price, credits, charge[1]))
                evidence.append([line, mention[0]])
            terms = f"US credit-mode price for {charge[1]} credits per image. Separate unlimited modes may apply depending on plan, period and resolution."
            if not options:
                yield quote(model,size,["studio"],rates_url,rate,display=charge[0]+" / image",
                            terms="Published credit charge at this resolution. Individual plan eligibility is unconfirmed.")
                continue
            row = plan_quote(model, size, rates_url, evidence, options, terms)
            yield {**row, "planUrl": url}


def price_table(page, header):
    section = re.search(r"^## Pricing\s*\n(.*?)(?=^## |\Z)", page, re.M | re.S)
    if not section or header not in section[1]:
        raise ValueError("Price table changed")
    table = section[1].split(header, 1)[1].split("\n\n", 1)[0]
    for line in table.splitlines():
        cells = [cell.strip() for cell in line.strip("|").split("|")]
        cells[0] = cells[0].removesuffix(" (default)")
        if not re.fullmatch(r"(?:0\.5|1|1\.5|2|4)k", cells[0], re.I):
            continue
        match = re.fullmatch(r"(?:~~\$[0-9.]+~~\s*)?\$(\d+(?:\.\d+)?)", cells[1].replace("\\$", "$"))
        if not match:
            raise ValueError("Unrecognized unit price")
        yield cells[0].upper(), match[1], line


def wavespeed():
    root = "https://wavespeed.ai/docs/docs-api/"
    for model, path, header in (
        ("nano-banana-pro","google/nano-banana-pro/text-to-image","| Resolution | Cost per image |"),
        ("nano-banana-2","google/nano-banana-2/text-to-image","| Resolution (`resolution`) | Default, no search |"),
        ("nano-banana-2.1","google/nano-banana-2.1/text-to-image","| Resolution | No search |"),
        ("seedream-5.5","bytedance/seedream-v5.5","| Resolution | Cost |"),
    ):
        url = root + path + ".md"
        rows = [r for r in price_table(request(url), header) if r[0] in SIZES[model]]
        if {size for size, _, _ in rows} != set(SIZES[model]):
            raise ValueError("Incomplete WaveSpeed resolution table")
        for size, price, line in rows:
            yield quote(model, size, BOTH, url, line, usd=price,
                        terms="Public playground and API unit price, including the displayed public discount where applicable. Search disabled.")
    for model in GPT_MODELS:
        url = root + f"openai/{model}/text-to-image.md"
        section = pricing_section(request(url))
        table = re.search(r"^\| Quality \| 1k \| 2k \| 4k \|\s*\n(\|[^\n]+\n)+", section, re.M | re.I)
        if not table:
            raise ValueError(f"{model}: missing quality/resolution matrix")
        medium, = [r for r in table[0].splitlines() if r.lower().startswith("| medium |")]
        cells = medium.strip("|").split("|")[1:]
        for size, cell in zip(SIZES[model], cells, strict=True):
            price = re.fullmatch(r"(?:~~\$[\d.]+~~\s*)?\$([\d.]+)",cell.strip())
            if not price:
                raise ValueError(f"{model}: unknown medium quality rate")
            yield quote(model,size,BOTH,url,[table[0].splitlines()[0],medium],usd=price[1],
                        terms="One text-to-image output at medium quality, PNG, no references.")
    for model,path,pattern in (
        ("nano-banana","google/nano-banana/text-to-image",r"^\* \*\*\$([\d.]+) per image\*\*$"),
        ("nano-banana-2-lite","google/nano-banana-2-lite/text-to-image",r"^\| 1 \| \$([\d.]+) \|$"),
        ("flux","wavespeed-ai/flux-1.1-pro",r"^\| Per run \(default settings, one image\) \| \$([\d.]+) \|$"),
    ):
        url = root + path + ".md"
        rate = re.search(pattern,pricing_section(request(url)),re.M)
        if not rate:
            raise ValueError(f"{model}: missing single image price")
        yield quote(model,"1K",BOTH,url,rate[0],usd=rate[1],terms="Published price for one standard text-to-image output.")


def pricing_section(page):
    match = re.search(r"^## Pricing\s*\n(.*?)(?=^## |\Z)",page,re.M | re.S)
    if not match:
        raise ValueError("Missing pricing section")
    return match[1]


def krea():
    yield from krea_api_catalog()
    model_url = "https://www.krea.ai/models/seedream-5-5"
    scales = "Seedream 5.5 offers 1.5K and 2K scales on Krea"
    if scales not in request(model_url):
        raise ValueError("Check Krea Seedream 5.5 resolutions")
    for size in SIZES["seedream-5.5"]:
        yield quote("seedream-5.5",size,["studio"],model_url,scales,
                    display="1.5K and 2K only" if size=="1K" else "Per-image rate unknown",
                    terms="Krea lists 1.5K and 2K. Its model page does not specify the compute units per image.")
    overview = "https://www.krea.ai/docs/user-guide/features/model-overview.md"
    guide = request(overview)
    if "| Model | Description | Best For | Speed | Credits |" not in guide:
        raise ValueError("Krea credit units changed")
    pricing_url = "https://www.krea.ai/pricing"
    tables = PriceTables(request(pricing_url)).tables
    header, = [t[0] for t in tables if t and t[0] and t[0][0].startswith("Annual ")]
    quotas, = [r for t in tables for r in t if len(r)==len(header) and r[0]=="Nano Banana Pro 1K"]
    options = []
    for cell, quota in zip(header[1:], quotas[1:]):
        if cell.split()[0] in ("Free","Business","Enterprise") or not quota:
            continue
        price = re.match(r"(.+?) \$(\d+(?:\.\d+)?)\s*/month\b", cell)
        count = re.fullmatch(r"~([\d,]+) images", quota)
        if not price or not count:
            raise ValueError("Unrecognized Krea individual plan or image allowance")
        options.append(annual_option(price[1], price[2], count[1], 1))
    for model in ("nano-banana-pro", "nano-banana-2"):
        url = f"https://www.krea.ai/docs/api-reference/image/{model}.md"
        page = request(url)
        if "Fixed API prices in USD" not in page:
            raise ValueError("Krea billing basis changed")
        rows = list(price_table(page, "| Resolution | Price |"))
        if {size for size, _, _ in rows} != {"1K", "2K", "4K"}:
            raise ValueError("Incomplete Krea price table")
        for size, price, line in rows:
            yield quote(model, size, ["api"], url, line, usd=price, terms="Published fixed API rate in USD.")
        row = next((line for line in guide.splitlines() if f"/features/{model}.md)" in line), "")
        credits = re.search(r"[~](\d+) \|$", row)
        if not credits:
            raise ValueError("Studio credit estimate unavailable")
        for size in SIZES[model]:
            if model == "nano-banana-pro" and size == "1K":
                terms = "Monthly equivalent divided by the plan's published approximate number of Nano Banana Pro 1K images."
                yield plan_quote(model, size, pricing_url, [header, quotas], options, terms)
                continue
            yield quote(model, size, ["studio"], overview, row.split("|")[-2].strip(), display=f"≈ {credits[1]} credits (model)",
                        terms="General model estimate. The guide does not specify a resolution. Excluded from the unit average.")


def krea_api_catalog():
    url = "https://www.krea.ai/app/api/pricing"
    page = request(url)
    paths = {"nano-banana": "google/nano-banana", "nano-banana-2-lite": "google/nano-banana-flash-lite",
             "nano-banana-2.1": "google/nano-banana-2.1", **{m: "openai/" + m for m in GPT_MODELS}}
    for model, path in paths.items():
        # Bound the match to one catalog entry and the exact model endpoint.
        item = re.search(r'pricing:\{((?:(?!endpointPath:|\{name:).)*?)\},endpointPath:"/generate/image/'
                         + re.escape(path) + '"', page)
        if not item:
            raise ValueError(f"Missing Krea API entry for {model}")
        if item[1].startswith('type:"variable"'):
            for size in SIZES[model]:
                yield quote(model,size,["api"],url,item[0],display="Usage-based",
                            terms="Krea calculates the price after generation. No fixed USD rate for this configuration.")
            continue
        points = re.fullmatch(r'type:"fixed",summary:"[^"]+",displayPricePoints:\[(.+)\]', item[1])
        if not points:
            raise ValueError(f"Unknown Krea API billing for {model}")
        sizes = set()
        for point in points[1].split("},{"):
            rate = re.fullmatch(r'\{?dimensions:\{(?:resolution:"([^"]+)")?\},priceDollars:(\d*\.\d+|\d+),unit:"request"\}?',point)
            if not rate or (not rate[1] and len(SIZES[model]) != 1):
                raise ValueError(f"Ambiguous Krea API price for {model}")
            size = rate[1] or SIZES[model][0]
            sizes.add(size)
            yield quote(model,size,["api"],url,item[0],usd=rate[2],terms="Fixed API price for one generation.")
        if sizes != set(SIZES[model]):
            raise ValueError(f"Incomplete Krea API rates for {model}")


def timestamp():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def openart():
    model_url = "https://openart.ai/blog/seedream-image-models-compared/"
    table, = [t for t in PriceTables(request(model_url)).tables if t and t[0][:2]==["On OpenArt","Seedream 5.5"]]
    sizes, = [r[1] for r in table if r[0]=="Picture sizes"]
    cost, = [r[1] for r in table if r[0]=="Credit cost"]
    if cost != "Fewer credits than Seedream 5.0 Pro":
        raise ValueError("Review updated OpenArt Seedream credit cost")
    for size in sizes.split(", "):
        if size in SIZES["seedream-5.5"]:
            yield quote("seedream-5.5",size,["studio"],model_url,[sizes,cost],display="Credits per image unknown",
                        terms="OpenArt lists this resolution and says it costs fewer credits than Seedream 5.0 Pro. The guide gives no exact credit charge.")
    url = "https://openart.ai/llms-full.txt"
    page = request(url)
    section = re.search(r"^## Pricing and free trial(.*?)(?=^## )", page, re.M | re.S)
    if not section or "Nano Banana Pro" not in page:
        raise ValueError("OpenArt guide changed")
    plan = re.search(r"^\| Starter \| \$(\d+(?:\.\d+)?) \| \$(\d+(?:\.\d+)?) \| ([\d,]+) \|$", section[1], re.M)
    date = re.search(r"prices checked (\d{4}-\d{2}-\d{2})", section[1])
    if not plan or not date:
        raise ValueError("Missing plan or source verification date")
    rates_url = "https://i18n.openart.ai/ai-model/nano-banana-2-lite/"
    rates, = [t for t in PriceTables(request(rates_url)).tables if t and t[0]==["Model","Nano Banana 2","Nano Banana 2 Lite"]]
    resolutions, = [r for r in rates if r[0]=="Resolution"]
    charges, = [r for r in rates if r[0]=="Credits per image"]
    if resolutions[2] != "1K" or not re.fullmatch(r"\d+, flat",charges[2]):
        raise ValueError("Review OpenArt Lite flat rate")
    credit_rates = [("nano-banana-2-lite", "1K", charges[2].split(",")[0])]
    for cell in charges[1].split(", "):
        match = re.fullmatch(r"(\d+) at (1K|2K|4K)",cell)
        if not match:
            raise ValueError("Review OpenArt resolution-specific charges")
        credit_rates.append(("nano-banana-2", match[2], match[1]))
    for model, size, charge in credit_rates:
        unit = Decimal(plan[2]) / Decimal(plan[3].replace(",", ""))
        yield quote(model,size,["studio"],rates_url,[charges,resolutions,plan[0],date[0]],display=f"{charge} credits / image",
                    terms=f"At the Starter annual allowance rate, {charge} credits are equivalent to ${unit*Decimal(charge):f} if all credits are used. OpenArt dates its plan guide {date[1]}.")
    for size in SIZES["nano-banana-pro"]:
        yield quote("nano-banana-pro", size, ["studio"], url, [plan[0], date[0]],
                    display=f"${Decimal(plan[2])/Decimal(plan[3].replace(',', '')):f} / credit",
                    terms=f"Starter includes {plan[3]} monthly credits. At full use, ${plan[2]} ÷ {plan[3]} = ${Decimal(plan[2])/Decimal(plan[3].replace(',', '')):f} per credit. OpenArt dates its price guide {date[1]}. The model's credit charge is unverified.")


def fal():
    model_url = "https://fal.ai/models/bytedance/seedream/v5.5/text-to-image"
    page = re.sub(r"</?strong>", "", request(model_url))
    rates = re.search(r"Billing is calculated per output image\. Each image costs \$([\d.]+) at 1K or 1\.5K, \$([\d.]+) at 2K, or \$([\d.]+) at 4K\.",page)
    if not rates:
        raise ValueError("Review fal Seedream 5.5 text-to-image rate")
    for size in SIZES["seedream-5.5"]:
        yield quote("seedream-5.5",size,BOTH,model_url,rates[0],usd=rates[2] if size=="2K" else rates[1],
                    terms="One output image at the selected resolution, with no reference images.")
    paths = {m: f"fal-ai/{m}" for m in ("nano-banana","nano-banana-pro","nano-banana-2")}
    paths.update({m:f"google/{m}" for m in ("nano-banana-2.1","nano-banana-2-lite")})
    for model in GPT_MODELS:
        family, tier = model.rsplit("-",1)
        paths[model] = f"openai/{family}/{tier}/text-to-image"
    for model,path in paths.items():
        url = "https://fal.ai/models/" + path
        yield from fal_model_rates(model, url, PageText(request(url)).text)


def fal_model_rates(model, url, text):
    number = r"(\d+(?:\.\d+)?)"
    if model in ("nano-banana", "nano-banana-pro", "nano-banana-2"):
        label = "Each image costs" if model=="nano-banana" else "Your request will cost"
        suffix = "" if model=="nano-banana" else " per image"
        rate = re.search(label + r" \$" + number + suffix,text)
        if not rate:
            raise ValueError(f"Missing fal unit price for {model}")
        base = Decimal(rate[1])
        multipliers = {"1K":1}
        evidence = [rate[0]]
        if model=="nano-banana-pro":
            rule = "4K outputs will be charged at double the standard rate."
            if rule not in text:
                raise ValueError("Review fal Pro resolution pricing")
            multipliers.update({"2K":1,"4K":2})
            evidence.append(rule)
        elif model=="nano-banana-2":
            high = re.search("2K and 4K outputs will be charged at " + number + " times and " + number + " times the standard rate",text)
            low = re.search(r"0\.5K \(512px\) resolution outputs will be charged at " + number + " times the standard rate",text)
            if not high or not low:
                raise ValueError("Review fal Nano Banana 2 resolution pricing")
            multipliers.update({"2K":Decimal(high[1]),"4K":Decimal(high[2]),"0.5K":Decimal(low[1])})
            evidence.extend([low[0],high[0]])
        for size, multiplier in multipliers.items():
            yield quote(model,size,BOTH,url,evidence,usd=base*multiplier,terms="One standard output, with optional search and extra thinking disabled.")
        return
    tokens = re.search(r"Text(?:/thinking)? tokens \(per 1M\): (\$[\d.,$\w ]+? output\.) Image tokens \(per 1M\): (\$[\d.,$\w ]+? output\.)", text)
    if not tokens:
        raise ValueError(f"Missing fal token billing for {model}")
    for size in SIZES[model]:
        yield quote(model,size,BOTH,url,tokens[0],display="Token-based",terms=tokens[0]+" The total depends on the request.")


VIDEO_SIZES = json.loads((ROOT / "lib/video-price-configs.json").read_text())


def clip_price(model, size, channels, url, evidence, amount, *, seconds=1, terms=None):
    description = terms or ("Five-second source clip edited to the same length." if model.endswith(" Edit")
                            else "Five seconds of 16:9 video from a text prompt, without a video reference.")
    return quote(model,size,channels,url,evidence,usd=Decimal(str(amount))*seconds,terms=description)


def sume_video():
    url = "https://api.sume.com/v1/open/catalog"
    guide = "https://www.sume.com/docs/video"
    draft_rule = "It costs what a 480p clip of that length costs."
    draft_confirmed = draft_rule in PageText(request(guide)).text
    for model in json.loads(request(url))["data"]["models"]:
        name, price = model["name"], model["pricing"]
        if model["kind"] != "video" or name not in VIDEO_SIZES or price["unit"]!="second" or price["currency"]!="USD":
            continue
        caps = model["capabilities"]
        if not (caps.get("text_to_video") and "16:9" in caps["aspect_ratios"] and caps["duration_seconds"]["min"]<=5<=caps["duration_seconds"]["max"]):
            continue
        for option in price["options"]:
            size = option.get("resolution")
            if size not in VIDEO_SIZES[name] or option["label"] != size:
                continue
            yield clip_price(name,size,BOTH,url,option,option["usd"],seconds=5)
            if name=="Seedance 2.5" and size=="480p" and draft_confirmed:
                yield clip_price(name+" Draft",size,BOTH,url,[guide,draft_rule,option],option["usd"],seconds=5,
                                 terms="Five-second draft only. Finalization is billed separately.")
    edit_url = "https://www.sume.com/compare/seedance-2-5-price"
    table, = [t for t in PriceTables(request(edit_url)).tables if t and t[0][:2]==["Option","Sume"]]
    for row in table:
        edit = re.fullmatch(r"Edit at (480p|720p), per input \+ output second",row[0])
        if edit:
            yield clip_price("Seedance 2.5 Edit",edit[1],BOTH,edit_url,row,row[1].removeprefix("$"),seconds=10,
                             terms="Five input seconds plus five output seconds at Sume's published edit rate.")


def kie_video():
    url = "https://api.kie.ai/client/v1/model-pricing/page"
    for query in ("seedance", "kling 4", "omni-flash-1-2"):
        data = json.loads(request(url,{"pageNum":1,"pageSize":100,"modelDescription":query}))["data"]
        if len(data["records"]) != data["total"]:
            raise ValueError("Incomplete Kie video catalog")
        for r in data["records"]:
            if r["creditUnit"]!="per second" or r["interfaceType"]!="video":
                continue
            label = r["modelDescription"].lower()
            seed = re.fullmatch(r"bytedance/seedance-2-5(-flash)?, (480p|720p|1080p|4k) no video",label)
            kling = re.fullmatch(r"kling 4\.0( flash)?, reference-to-video, (720p|1080p|4k) no video input",label)
            omni = re.fullmatch(r"google/gemini-omni-flash-1-2, video, (720p|1080p|4k)",label)
            if seed or kling:
                match = seed or kling
                name = ("Seedance 2.5" if seed else "Kling 4.0") + (" Flash" if match[1] else "")
                size = match[2]
            elif omni:
                name, size = "Gemini Omni Flash 1.2", omni[1]
            else:
                continue
            size = size.replace("4k","4K")
            yield clip_price(name,size,BOTH,r["anchor"],r,r["usdPrice"],seconds=5)
            if omni and size=="720p":
                rule = "video editing is billed for the length of the input video at the same rates"
                if rule in PageText(request(r["anchor"])).text.lower():
                    yield clip_price(name+" Edit",size,BOTH,r["anchor"],[rule,r],r["usdPrice"],seconds=5)


def krea_video():
    url = "https://www.krea.ai/app/api/pricing"
    page = request(url)
    for entry in page.split('{name:"')[1:]:
        name = entry.split('"',1)[0]
        if name not in VIDEO_SIZES or 'scope:"video",pricing:{type:"fixed"' not in entry:
            continue
        points = entry.split('displayPricePoints:[',1)[1].split(']',1)[0]
        for dims,amount,unit in re.findall(r'\{dimensions:\{([^{}]*)\},priceDollars:(\d*\.?\d+),unit:"(second|request)"\}',points):
            dimensions = dict(re.findall(r'(\w+):("[^"]*"|true|false|\d+)',dims))
            size = dimensions.pop("resolution",'""').strip('"').replace("4k","4K")
            if not dims and name=="Kling 4.0 Flash" and "720p" in entry:
                size = "720p"
            if size not in VIDEO_SIZES[name]:
                continue
            if unit=="request" and dimensions not in ({"duration":"5"},{"billableSeconds":"5"}):
                continue
            if unit=="second" and dimensions not in ({},{"hasVideoReference":"false"},{"dynamicRange":'"sdr"'}):
                continue
            yield clip_price(name,size,["api"],url,[name,dims,amount,unit],amount,seconds=5 if unit=="second" else 1)
    url = "https://www.krea.ai/pricing"
    tables = PriceTables(request(url)).tables
    header, = [t[0] for t in tables if t and t[0][0].startswith("Annual ")]
    quotas, = [r for t in tables for r in t if r[0]=="Seedance 2.5 5s, 720p, no video reference"]
    options = []
    for cell, quota in zip(header[1:],quotas[1:],strict=True):
        if cell.split()[0] in ("Free","Business","Enterprise") or not quota:
            continue
        price = re.match(r"(.+?) \$(\d+(?:\.\d+)?)\s*/month",cell)
        count = re.fullmatch(r"~?([\d,]+) videos",quota)
        if not price or not count:
            raise ValueError("Krea video subscription changed")
        options.append(annual_option(price[1],price[2],count[1],1))
    yield plan_quote("Seedance 2.5","720p",url,[header,quotas],options,"Published five-second clip allowances.")


def wavespeed_video():
    # Header names distinguish reference-input pricing from output-only pricing.
    routes = {
        "Seedance 2.5":("bytedance/seedance-2.5/text-to-video","duration 5 s"),
        "Seedance 2.5 Flash":("bytedance/seedance-2.5-flash/text-to-video","5 seconds"),
        "Seedance 2.5 Edit":("bytedance/seedance-2.5/video-edit","5 s"),
        "Seedance 2.5 Flash Edit":("bytedance/seedance-2.5-flash/video-edit","Per second of source video"),
        "Kling 4.0":("kwaivgi/kling-v4.0/text-to-video","5 s"),
        "Kling 4.0 Flash":("kwaivgi/kling-v4.0-flash/text-to-video",None),
        "MAGI-2":("sand-ai/magi-2/text-to-video",None),
        "Wan 3.0 Prime":("alibaba/wan-3.0-prime/text-to-video","Per 5s"),
        "Gemini Omni Flash 1.2":("google/gemini-omni-1.2-flash/text-to-video","5 s"),
        "Gemini Omni Flash 1.2 Edit":("google/gemini-omni-1.2-flash/video-edit","5 s source"),
    }
    for name,(path,column) in routes.items():
        url = "https://wavespeed.ai/docs/docs-api/"+path+".md"
        page = request(url)
        section = pricing_section(page)
        if not column:
            pattern = (r"\| 5s \(default\) \| \$([\d.]+) \|" if name=="MAGI-2"
                       else r"\$([\d.]+) per second of output at 720p")
            rate = re.search(pattern,section)
            if not rate or (name=="MAGI-2" and "1080p" not in page):
                raise ValueError("Review WaveSpeed price for "+name)
            yield clip_price(name,VIDEO_SIZES[name][0],BOTH,url,rate[0],rate[1],seconds=1 if name=="MAGI-2" else 5)
            continue
        blocks = re.findall(r"(?:^\|[^\n]+\n?)+",section,re.M)
        for block in blocks:
            cells = [[c.strip() for c in line.strip("|").split("|")] for line in block.splitlines()]
            if cells[0][0]!="Resolution" or column not in cells[0]:
                continue
            idx = cells[0].index(column)
            for row in cells[2:]:
                size = row[0].replace("4k","4K")
                if size not in VIDEO_SIZES[name]:
                    continue
                rate = re.fullmatch(r"(?:~~\$[\d.]+~~\s+)?\$([\d.]+)",row[idx])
                if not rate:
                    raise ValueError("Review WaveSpeed video price for "+name)
                yield clip_price(name,size,BOTH,url,[cells[0],row],rate[1],seconds=5 if column.startswith("Per second") else 1)
            break
        else:
            raise ValueError("Missing WaveSpeed price table for "+name)


def higgsfield_video():
    root = "https://open.higgsfield.ai/models/"
    for model,path in (("Seedance 2.5","bytedance/seedance-2.5/text-to-video"),
                       ("Seedance 2.5 Edit","bytedance/seedance-2.5/video-edit"),
                       ("Wan 3.0 Prime","alibaba/wan-3.0-prime/text-to-video"),
                       ("Kling 4.0","kling-video/v4.0/text-to-video")):
        url = root+path+"/api-reference"
        page = request(url)
        rule = re.search(r'pricing_description:"(Standard self-serve rates in USD per video second: [^"]+)',page)
        if not rule or "Total price = selected rate" not in rule[1]:
            raise ValueError("Review Higgsfield API rates for "+model)
        for size,rate in re.findall(r"(480p|720p|1080p|4K): \$([\d.]*\d)",rule[1].split("Total price")[0]):
            if size in VIDEO_SIZES[model]:
                yield clip_price(model,size,["api"],url,rule[1],rate,seconds=5)
        if model=="Seedance 2.5":
            draft, = [t for t in PriceTables(page).tables if t and t[0][1:2]==["480p draft, USD / output second"]]
            row, = [r for r in draft if r[0].startswith("Without video input")]
            yield clip_price(model+" Draft","480p",["api"],url,[draft[0],row],row[1].removeprefix("$"),seconds=5,
                             terms="Standalone draft, excluding the separate finalization charge.")
    url = "https://geo.higgsfield.ai/blog/best-platform-music-videos-ai-visuals"
    table, = [t for t in PriceTables(request(url)).tables if t and t[0][:2]==["Model","Credits per second"]]
    if "Plus plan" not in table[0][-1]:
        raise ValueError("Review eligible Higgsfield plan")
    plus, = [p for p in higgsfield_annual_plans() if p[0]=="Plus"]
    for row in table[1:]:
        name, _, size = row[0].partition(", ")
        if size in VIDEO_SIZES.get(name,[]):
            credits = Decimal(row[1])*5
            option = annual_option(plus[0],plus[2],plus[1],credits)
            offer = plan_quote(name,size,url,[row,plus[3]],[option],f"{credits:g} credits per clip. The model guide verifies the Plus plan.")
            yield {**offer,"planUrl":"https://higgsfield.ai/pricing.md"}
    url = "https://open.higgsfield.ai/explore/video"
    catalog = PageText(request(url)).text
    rate = re.search(r"Kling 4\.0 Flash Generate 720p videos from text prompts with Kling 4\.0 Flash\. [^.]+\. (\d+\.\d+) / s",catalog)
    if rate:
        yield clip_price("Kling 4.0 Flash","720p",["api"],url,rate[0],rate[1],seconds=5)


def fal_video():
    root = "https://fal.ai/models/"
    for name,path in (("Kling 4.0","kling/v4/text-to-video"),("Kling 4.0 Flash","kling/v4/flash/text-to-video")):
        url = root+path
        text = PageText(request(url)).text
        sentence = re.search(r"(?:Each second of output costs|Video costs) (.+?) \.",text)
        if not sentence:
            raise ValueError("Missing fal video rate for "+name)
        for rate,size in re.findall(r"\$([\d.]+) (?:per second )?at (720p|1080p|4K)",sentence[0]):
            yield clip_price(name,size,BOTH,url,sentence[0],rate,seconds=5)
    for suffix in ("text-to-video","edit"):
        url = root+"google/gemini-omni-flash/v1.2/"+suffix
        name = "Gemini Omni Flash 1.2" + (" Edit" if suffix=="edit" else "")
        text = PageText(request(url)).text
        if "charged for input tokens" not in text:
            raise ValueError("Review fal Gemini input billing")
        for size,rate in re.findall(r"for (720p|1080p|4K)\s*,\s*\$([\d.]+) per second",text,re.I):
            if size in VIDEO_SIZES[name]:
                output = Decimal(rate)*5
                yield quote(name,size,BOTH,url,[size,rate],display=f"${output:g} + input",
                            terms="Five seconds of output plus separately metered input tokens.")
    for name,path in (("Seedance 2.5","bytedance/seedance-2.5/us/text-to-video"),
                      ("Seedance 2.5 Flash","bytedance/seedance-2.5/flash/text-to-video")):
        url = root+path
        text = PageText(request(url)).text
        if "per 1,000 tokens" not in text:
            raise ValueError("Review fal Seedance token billing")
        for size,rate in re.findall(r"for (480p|720p|1080p|4K), (?:your request will cost |you will be charged )?roughly \$([\d.]+) per second",text,re.I):
            total = Decimal(rate)*5
            yield quote(name,size,BOTH,url,[size,rate],display=f"≈ ${total:g} / clip",
                        terms="fal's approximate output charge for five seconds. Final billing uses tokens.")
            if name=="Seedance 2.5" and size=="480p" and "draft" in text.lower():
                guide = "https://fal.ai/learn/tools/how-to-access-seedance-2-5-on-fal"
                if "draft bills at the 480p rate" in PageText(request(guide)).text.lower():
                    yield quote(name+" Draft",size,BOTH,guide,[url,size,rate],display=f"≈ ${total:g} / draft",
                                terms="Estimated charge for a 480p draft only. Finalization is separate.")


def openart_video():
    url = "https://openart.ai/blog/seedance-2-5-black-friday-pricing/"
    match = re.search(r"On OpenArt, a 5 second Seedance 2\.5 clip at 720p with audio costs ([\d,]+) credits",
                      PageText(request(url)).text)
    if not match:
        raise ValueError("Review OpenArt Seedance 2.5 credit cost")
    plans_url = "https://openart.ai/llms-full.txt"
    guide = request(plans_url)
    header = "| Plan | Monthly billing | Annual billing (per month) | Credits per month |"
    if header not in guide:
        raise ValueError("Missing OpenArt annual plan table")
    table = guide.split(header,1)[1].split("\n\n",1)[0]
    plans = re.findall(r"^\| (Starter|Plus|Pro|Wonder) \| \$[\d.]+ \| \$([\d.]+) \| ([\d,]+) \|$",table,re.M)
    options = [annual_option(name,price,credits,match[1]) for name,price,credits in plans]
    row = plan_quote("Seedance 2.5","720p",url,[match[0],table],options,match[1]+" credits per five-second clip with audio.")
    yield {**row,"planUrl":plans_url}


VIDEO_READERS = {"Higgsfield":higgsfield_video,"Kie AI":kie_video,"fal":fal_video,"WaveSpeed":wavespeed_video,
                 "Sume":sume_video,"Krea":krea_video,"OpenArt":openart_video}


def refresh(*, include_video=True):
    snapshot = json.loads(SNAPSHOT.read_text(encoding="utf-8")) if SNAPSHOT.exists() else {}
    sources = {"Sume": sume, "Kie AI": kie, "Higgsfield": higgsfield, "WaveSpeed": wavespeed, "Krea": krea, "OpenArt": openart}
    sources["fal"] = fal
    if include_video:
        sources.update({"video/"+name:reader for name,reader in VIDEO_READERS.items()})
    audit, failures, lost = {}, [], {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
        jobs = {name: pool.submit(lambda read: list(read()), read) for name, read in sources.items()}
        for name, job in jobs.items():
            try:
                rows = job.result()
                keys = [(r["model"], r["size"], ch) for r in rows for ch in r["channels"]]
                if not rows or len(set(keys)) != len(keys):
                    raise ValueError("Empty or ambiguous prices")
                previous = snapshot.get(name, {}).get("rows", [])
                old_keys = {(r["model"], r["size"], ch) for r in previous for ch in r["channels"]}
                missing = sorted(old_keys.difference(keys))
                if missing:
                    lost[name] = missing
                    failures.append(name)
                    print(f"{name}: removed {len(missing)} unconfirmed configuration/channel prices", file=sys.stderr)
                audit[name] = [{"model":r["model"], "size":r["size"], "source":r["url"], "record":r.pop("evidence")} for r in rows]
                snapshot[name] = {"checked":timestamp(), "rows":rows}
                print(f"{name}: {len(rows)} observations")
            except Exception as error:
                print(f"{name}: {error}", file=sys.stderr)
                failures.append(name)
    directory = ROOT / ".esquisse/price-evidence"
    directory.mkdir(parents=True, exist_ok=True)
    evidence = {"checked":timestamp(), "sources":audit, "failures":failures, "lostCoverage":lost, "snapshot":snapshot}
    content = json.dumps(evidence, ensure_ascii=False, indent=2).encode()
    (directory / (hashlib.sha256(content).hexdigest()+".json")).write_bytes(content)
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=SNAPSHOT.parent, delete=False) as f:
        json.dump(snapshot, f, ensure_ascii=False, indent=2, allow_nan=False)
        f.write("\n")
    os.replace(f.name, SNAPSHOT)
    return int(bool(failures))


if __name__ == "__main__":
    sys.exit(refresh())
