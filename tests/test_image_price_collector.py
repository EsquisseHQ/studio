import importlib.util
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch


script = Path(__file__).resolve().parents[1] / "scripts/collect-image-prices.py"
spec = importlib.util.spec_from_file_location("collector", script)
collector = importlib.util.module_from_spec(spec)
spec.loader.exec_module(collector)


class ImagePriceCollectorTest(unittest.TestCase):
    def test_sume_edit_bills_both_input_and_output_seconds(self):
        table = "<table><tr><th>Option</th><th>Sume</th></tr><tr><td>Edit at 720p, per input + output second</td><td>$0.15</td></tr></table>"
        def source(url):
            if url.endswith("/catalog"):
                return json.dumps({"data":{"models":[]}})
            return table if "/compare/" in url else ""
        with patch.object(collector, "request", side_effect=source):
            row, = collector.sume_video()
        self.assertEqual((row["model"], row["size"], row["cents"]), ("Seedance 2.5 Edit", "720p", 150))
        self.assertCountEqual(row["channels"], ["studio", "api"])

    def test_kie_hyphenated_models_keep_token_and_unspecified_quality_separate(self):
        labels = [("nano-banana-2-lite, 1k","per image","0.02"),
                  ("nano-banana-2-1, 2K","per image","0.03"),
                  ("gpt-image-2-5-sunburst, text-to-image, 1K","per image","0.03"),
                  ("gpt-image-2-6-flare, text-to-image / image-to-image, Image Output","per million tokens","27")]
        def catalog(url, body):
            records = [dict(modelDescription=name,interfaceType="image",creditUnit=unit,usdPrice=price,
                            creditPrice="4",anchor="https://kie.ai/pricing") for name,unit,price in labels
                       if body["modelDescription"] in name]
            return json.dumps({"data":{"records":records,"total":len(records)}})
        with patch.object(collector,"request",side_effect=catalog):
            rows = {(r["model"],r["size"]):r for r in collector.kie()}
        self.assertEqual(rows["nano-banana-2-lite","1K"]["cents"],2)
        self.assertEqual(rows["nano-banana-2.1","2K"]["cents"],3)
        self.assertIsNone(rows["gpt-image-2.5-sunburst","1K"]["cents"])
        self.assertIsNone(rows["gpt-image-2.6-flare","4K"]["cents"])

    def test_fal_resolution_multipliers_require_both_rules(self):
        base = "Your request will cost $0.08 per image."
        high = "2K and 4K outputs will be charged at 1.5 times and 2 times the standard rate."
        low = "0.5K (512px) resolution outputs will be charged at 0.75 times the standard rate."
        rates = lambda text: list(collector.fal_model_rates("nano-banana-2","https://fal.ai",text))
        with self.assertRaises(ValueError):
            rates(base + high)
        self.assertEqual({r["size"]:r["cents"] for r in rates(base+high+low)},{"0.5K":6,"1K":8,"2K":12,"4K":16})

    def test_entry_plan_uses_commitment_and_keeps_effective_price_separate(self):
        premium = collector.annual_option("Premium", 200, 20000, 2)
        basic = collector.annual_option("Basic", 10, 100, 2)
        row = collector.plan_quote("model", "1K", "https://example.com", [], [premium, basic], "")
        self.assertEqual(row["planOptions"], [basic, premium])
        self.assertAlmostEqual(row["planCents"], 20)
        self.assertIsNone(row["cents"])
        self.assertEqual(row["channels"], ["studio"])
        with self.assertRaises(ValueError):
            collector.annual_option("Basic", 10, 0, 2)

    def test_lost_resolution_and_failed_provider(self):
        def prices():
            return [collector.quote("model", "1K", ["studio"], "https://example.com", "published rate", usd="0.08", terms="")]

        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            path = root / "snapshot.json"
            previous = {"checked":"2020-01-01T00:00:00Z", "rows":[{**prices()[0], "size":"4K"}]}
            path.write_text(json.dumps({"Sume":previous,"Krea":previous}), encoding="utf-8")
            with patch.multiple(collector, ROOT=root, SNAPSHOT=path, sume=prices, kie=prices,
                                higgsfield=prices, wavespeed=prices, openart=prices, fal=prices), \
                    patch.object(collector, "krea", side_effect=ValueError("source changed")):
                self.assertEqual(collector.refresh(include_video=False), 1)
            snapshot = json.loads(path.read_text(encoding="utf-8"))
            self.assertEqual(snapshot["Krea"], previous)
            self.assertEqual([r["size"] for r in snapshot["Sume"]["rows"]], ["1K"])
            audit_path, = (root / ".esquisse/price-evidence").glob("*.json")
            audit = json.loads(audit_path.read_text(encoding="utf-8"))
            self.assertEqual(audit["lostCoverage"]["Sume"], [["model","4K","studio"]])
            self.assertCountEqual(audit["failures"], ["Krea","Sume"])
