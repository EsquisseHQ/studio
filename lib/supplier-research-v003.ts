import type { DatabaseSync } from 'node:sqlite'

type Scores = [price: number, scale: number, resale: number, value: number]
type Offer = [
  supplier: string, offer: string,
  usd1k: number | null, usd2k: number | null, usd4k: number | null,
  source: string, note: string, scores: Scores | null, resaleWithAgreement: number | null
]

// Immutable procurement snapshot. Quotes and provider enablement use their own configuration.
const offers: Offer[] = [
  ["ImgAPI (CN)", "Domestic CNY checkout", 0.018, 0.024, 0.0301, "https://www.imgapi.vip/banana-pro", "CNY 0.12 / 0.16 / 0.20. Checkout eligibility and card acceptance in France unconfirmed.", [10,5,3,7], null],
  ["APIMart", "Ext Gold", 0.02, 0.02, 0.03, "https://apimart.ai/pricing", "External route. Written authorization required for white label. Lock routing to control fallback spend. [Details](https://apimart.ai/terms).", [10,7,2,8], null],
  ["ImgAPI", "International USD offer", 0.0215, 0.0287, 0.0358, "https://imgapi.ai/nano-banana-pro-api", "Resolution table gives 12 / 16 / 20 credits. Some headline text still quotes 16 for 1K. Verify the quote. [Details](https://imgapi.ai/terms).", [9,5,3,7], null],
  ["reAPI", "Default", 0.025, 0.025, 0.03, "https://reapi.ai/models/gemini-3-pro-image-preview", "Up to 14 references. Bills completed jobs. Official Google is a separate, more expensive route. [Details](https://reapi.ai/terms).", [9,8,6,9], null],
  ["OpenGptApi", "Channel 001", 0.026848, 0.029831, 0.029831, "https://opengptapi.com/en-US/pricing/", "Only square 2K and 4K shown at this rate. Published for generation. AUP bars unauthorized resale. [Details](https://opengptapi.com/en-US/legal/aup/).", [9,5,2,7], null],
  ["ArgoLink", "Standard", 0.03, 0.03, 0.03, "https://argolink.io/en/models/nano-banana-pro", "Up to 14 reference images. Card top-up from $5. No downstream grant identified. [Details](https://argolink.io/en/terms).", [9,6,3,8], null],
  ["GetVibe", "White", 0.0375, 0.0375, 0.05, "https://getvibeapi.com/model/nano-banana-pro", "Default route. Card top-up from $1 plus 3%. Written white-label program scores 9/10 if accepted for this use. [Details](https://getvibeapi.com/legal/terms).", [8,7,2,9], 9],
  ["GetVibe", "Pixel", 0.0375, 0.0375, 0.05, "https://getvibeapi.com/model/nano-banana-pro", "Alternative route. Same published rates. Same reseller conditions. [Details](https://getvibeapi.com/legal/terms).", [8,7,2,8], 9],
  ["Rendergrid", "Standard", 0.04, 0.04, 0.07, "https://rendergrid.io/pricing", "Resale expressly allowed in §6.2. Self-service funding in USDT. 100 tasks queued or in progress per account. [Details](https://rendergrid.io/legal/terms).", [8,7,10,8], null],
  ["Astral Nexus", "Standard", 0.04, 0.06, 0.1, "https://astralgames.ai/model/google/nano-banana-pro", "No binding model capacity or downstream grant established on the public offer. [Details](https://astralgames.ai/terms).", [8,5,3,6], null],
  ["Nereo", "Standard", 0.0455, 0.0455, 0.0796, "https://www.nereo.io/nano-banana-pro-api", "4K upscaled from 2K. Written consent required for raw resale. [Details](https://api.nereo.io/tr/terms-of-service).", [8,6,2,6], null],
  ["Atlas Cloud", "Developer floor", null, null, null, "https://www.atlascloud.ai/models/google/nano-banana-pro/text-to-image-developer", "Published floor; a 1K-specific quote is unverified. Floor for generation and edit. Quote selected parameters. Thin-wrapper resale expressly restricted. [Details](https://www.atlascloud.ai/docs/policies). Listed at $0.049 per image without a verified 1K-specific rate.", [8,7,1,7], null],
  ["BetterToken", "Standard", 0.05, 0.07, 0.08, "https://bettertoken.ai/en/nano-banana-pro-api/", "Card and enterprise contracting available. No standard reseller grant identified. [Details](https://bettertoken.ai/en/enterprise/).", [8,6,3,7], null],
  ["OpenGptApi", "Channel 002", 0.059661, 0.059661, 0.059661, "https://opengptapi.com/en-US/pricing/", "Ten aspect ratios published across sizes. Same resale restriction. [Details](https://opengptapi.com/en-US/legal/aup/).", [7,5,2,6], null],
  ["OpenGptApi", "Channel 003", 0.065627, 0.065627, 0.104407, "https://opengptapi.com/en-US/pricing/", "Resolution and aspect matter. Same resale restriction. [Details](https://opengptapi.com/en-US/legal/aup/).", [7,5,2,5], null],
  ["Google Cloud", "Flex, output estimate", 0.067, 0.067, 0.12, "https://cloud.google.com/model-garden/pricing", "Lower service priority. Provider-operated. Cloud Services resale restricted by standard terms. [Details](https://cloud.google.com/terms/).", [7,8,1,8], null],
  ["Google Cloud", "Batch, output estimate", 0.067, 0.067, 0.12, "https://cloud.google.com/model-garden/pricing", "Scheduled jobs. Suitable for volume without an interactive deadline. [Details](https://cloud.google.com/terms/).", [7,9,1,9], null],
  ["Kinovi", "Standard", 0.067, 0.067, 0.12, "https://dev.kinovi.ai/docs/models/nanobanana-pro", "Terms describe personal, nontransferable credits. No downstream grant established. [Details](https://dev.kinovi.ai/terms-of-use).", [7,5,3,6], null],
  ["APIYI", "Token billing", 0.075, 0.075, 0.11, "https://docs.apiyi.com/en/api-capabilities/nano-banana-pricing", "Metered estimate. Inputs can affect the total. No affirmative wholesale grant identified. [Details](https://cf-index.apiyi.com/terms).", [7,7,3,7], null],
  ["UplinkSwitch", "Standard", 0.08, 0.08, 0.12, "https://uplinkswitch.ai/guides/nano-banana-pro", "Same price for edits. Terms expressly require written permission for a re-billed API. [Details](https://uplinkswitch.ai/terms).", [6,6,2,7], null],
  ["APIYI", "Fixed", 0.09, 0.09, 0.09, "https://docs.apiyi.com/en/api-capabilities/nano-banana-pricing", "Flat 1K through 4K. Stripe payment documentation. No affirmative wholesale grant identified. [Details](https://cf-index.apiyi.com/terms).", [6,7,3,8], null],
  ["Kie.ai", "Standard", 0.09, 0.09, 0.12, "https://kie.ai/nano-banana-pro", "Operational docs describe queues and limits. Downstream rights unconfirmed. [Details](https://kie.ai/terms-of-use).", [6,7,3,7], null],
  ["LaoZhang", "Flat", 0.09, 0.09, 0.09, "https://blog.laozhang.ai/en/posts/nano-banana-pro-pricing", "Provider-published fixed rates. Model-specific guaranteed throughput unverified.", [6,5,3,7], null],
  ["PiAPI", "Standard", 0.105, 0.105, 0.18, "https://piapi.ai/docs/gemini-api/nano-banana-pro", "Developer docs and card checkout. Downstream rights unconfirmed.", [5,6,3,6], null],
  ["APIMart", "Official Gold, estimate", 0.1072, 0.1072, 0.192, "https://apimart.ai/pricing", "Official is APIMart’s designation. Model output estimate. Same resale restriction. [Details](https://apimart.ai/terms).", [5,7,2,7], null],
  ["CometAPI", "Standard, estimate", 0.1072, 0.1072, 0.192, "https://www.cometapi.com/models/google/gemini-3-pro-image/", "Image output estimate. Written permission for resale. [Details](https://www.cometapi.com/terms-of-service/).", [5,7,2,7], null],
  ["reAPI", "Official Google", 0.108, 0.108, 0.192, "https://reapi.ai/models/gemini-3-pro-image-preview", "Official Google is the supplier’s route designation. Same conditions as Default. [Details](https://reapi.ai/terms).", [5,8,6,7], null],
  ["CheaperGen", "Public API rate", 0.1197, 0.1197, 0.1995, "https://cheapergen.com/models/google/nano-banana-pro/api", "Input references can add cost. Written consent required for standalone resale. [Details](https://cheapergen.com/legal/acceptable-use).", [5,6,2,6], null],
  ["Sume", "Published API rate", 0.1215, 0.1215, 0.216, "https://www.sume.com/sume-api/pricing", "Current public rate card. No model-specific wholesale grant verified. [Details](https://www.sume.com/terms).", [4,6,3,6], null],
  ["EvoLink", "Standard", 0.126, 0.126, 0.224, "https://evolink.ai/nano-banana-pro", "Inputs and thinking may add cost. Resale requires approval. [Details](https://evolink.ai/terms).", [4,7,2,6], null],
  ["WaveSpeedAI", "Standard", 0.126, 0.126, 0.216, "https://wavespeed.ai/models/google/nano-banana-pro/edit", "Discount seen on model page. Text-to-image and edit endpoints. Non-sublicensable license. [Details](https://wavespeed.ai/static/terms).", [4,7,3,7], null],
  ["Google Cloud", "Standard, output estimate", 0.1344, 0.1344, 0.24, "https://cloud.google.com/model-garden/pricing", "Direct provider. Input and other billed tokens can add cost. Capacity options available. [Details](https://cloud.google.com/terms/).", [4,9,1,8], null],
  ["Google Gemini API", "Standard, output estimate", 0.1344, 0.1344, 0.24, "https://ai.google.dev/gemini-api/docs/pricing", "Google direct, developer API. Standard terms restrict equivalent API offerings. [Details](https://developers.google.com/terms).", [4,8,1,8], null],
  ["OpenRouter", "Standard, output estimate", 0.1344, 0.1344, 0.24, "https://openrouter.ai/google/gemini-3-pro-image", "Terms expressly prohibit reselling API access to models. [Details](https://openrouter.ai/terms).", [4,8,0,6], null],
  ["Vercel", "AI Gateway, estimate", 0.1344, 0.1344, 0.24, "https://vercel.com/ai-gateway/models/gemini-3-pro-image", "Inferred from upstream pricing and gateway policy. Confirm account fees and downstream rights. [Details](https://vercel.com/docs/ai-gateway/pricing).", [4,8,3,6], null],
  ["Runware", "Starting price", null, null, null, "https://runware.ai/docs/models/google-nano-banana-pro", "Published floor; a 1K-specific quote is unverified. Model documentation lists a starting price. Standalone competing API needs permission. [Details](https://runware.ai/terms). Listed at $0.138 per image without a verified 1K-specific rate.", [4,8,2,6], null],
  ["Atlas Cloud", "Standard floor", null, null, null, "https://www.atlascloud.ai/models/google/nano-banana-pro/text-to-image-developer", "Published floor; a 1K-specific quote is unverified. Standard endpoint floor. Same thin-wrapper restriction. [Details](https://www.atlascloud.ai/docs/policies). Listed at $0.14 per image without a verified 1K-specific rate.", [4,7,1,6], null],
  ["GoEnhance", "Standard", 0.14, 0.14, 0.24, "https://platform.goenhance.ai/models/nano-banana-pro", "Generation and edit APIs. §4.3 requires permission for standalone resale. [Details](https://platform.goenhance.ai/fr/terms).", [4,6,2,6], null],
  ["Atlas Cloud", "Ultra floor", null, null, null, "https://www.atlascloud.ai/models/google/nano-banana-pro/text-to-image-developer", "Published floor; a 1K-specific quote is unverified. Ultra endpoint floor. Same thin-wrapper restriction. [Details](https://www.atlascloud.ai/docs/policies). Listed at $0.15 per image without a verified 1K-specific rate.", [3,7,1,5], null],
  ["Eachlabs", "Standard", 0.15, 0.15, 0.3, "https://www.eachlabs.ai/google/nano-banana/nano-banana-pro", "Own-product terms do not establish standalone resale rights. [Details](https://www.eachlabs.ai/terms-of-service/v2-0).", [3,6,3,5], null],
  ["fal", "Standard", 0.15, 0.15, 0.3, "https://fal.ai/nano-banana-pro", "Generation and edit APIs. Optional search costs extra. Standard terms restrict direct API exposure and resale. [Details](https://fal.ai/legal/terms-of-service).", [3,8,1,7], null],
  ["Prodia", "Standard", 0.15, 0.15, 0.3, "https://docs.prodia.com/reference/pricing/", "Public API tariff. Downstream reseller authorization unconfirmed.", [3,7,3,5], null],
  ["Replicate", "Standard", 0.15, 0.15, 0.3, "https://replicate.com/google/nano-banana-pro", "Official model on Replicate. Standard agreement restricts selling or sublicensing the service. [Details](https://replicate.com/terms/).", [3,8,1,7], null],
  ["Segmind", "Standard", 0.15, 0.15, 0.25, "https://blog.segmind.com/how-to-use-claude-code-segmind-to-create-ads-and-movie-visuals-from-your-terminal/", "Public provider pricing example. Written authorization required for downstream resale. [Details](https://www.segmind.com/terms).", [3,7,2,6], null],
  ["Krea", "API floor", null, null, null, "https://www.krea.ai/app/api/pricing", "Published floor; a 1K-specific quote is unverified. Paid developer API, billed separately from consumer subscriptions. Starting price only. Listed at $0.15 per image without a verified 1K-specific rate.", [3,7,3,5], null],
  ["Apiframe", "Standard", 0.19, 0.19, 0.38, "https://apiframe.ai/models/nano-banana-pro/pricing", "19 / 19 / 38 credits. Async jobs, webhooks, refunds for failures and concurrency tiers. [Details](https://docs-v2.apiframe.ai/docs/images/nano-banana/nano-banana-pro).", [2,7,3,5], null],
  ["Runway", "Standard", 0.2, 0.2, 0.4, "https://docs.dev.runwayml.com/guides/pricing/", "Developer API supports customer applications with Runway attribution. Standalone downstream rights unconfirmed. [Details](https://runwayml.com/terms-of-use).", [2,8,4,5], null],
  ["Kinoseed", "Default image, paid plan", null, null, null, "https://kinoseed.app/docs/guides/nano-banana-api", "Default image, resolution unspecified. Plan starts at $10 per month. One reference costs the same. Supplier discloses fal upstream. Listed at $0.6 per image without a verified 1K-specific rate.", [1,5,3,3], null],
  ["GetVibe", "Yellow", null, null, null, "https://getvibeapi.com/docs/media-models", "Unavailable in the route inventory. Previously listed from $0.015429.", null, null],
  ["APIMart", "Ext Platinum", 0.019, 0.019, 0.0285, "https://apimart.ai/pricing", "Membership pricing.", null, null],
  ["APIMart", "Ext Diamond", 0.018, 0.018, 0.027, "https://apimart.ai/pricing", "Membership pricing.", null, null],
  ["API.Airforce", "Public offer", null, null, null, "https://api.airforce/models/nano-banana-pro/", "Listed at $0.18 per generation. Resolution-specific quote and reseller terms unconfirmed.", null, null],
  ["AI/ML API", "Public offer", null, null, null, "https://hidden.aimlapi.com/models?b2f42d25_page=8&f5d7ed4c_page=1", "Catalog lists 0.325. Comparable image size and unit unconfirmed.", null, null],
  ["Magnific / Freepik", "Credits", null, null, null, "https://www.magnific.com/tr/api/pricing", "New API uses credits. Comparable USD rate unconfirmed.", null, null],
  ["Higgsfield", "Public catalog", null, null, null, "https://github.com/higgsfield-ai/skills/blob/main/higgsfield-generate/references/model-catalog.md", "Comparable USD API price unconfirmed.", null, null],
  ["ZenMux", "Public catalog", null, null, null, "https://zenmux.ai/google", "Comparable USD image price unconfirmed.", null, null],
  ["ModelsLab", "Public catalog", null, null, null, "https://modelslab.com/models?feature=llmaster&provider=google", "Comparable USD image price unconfirmed.", null, null],
  ["NanoCloud", "Public catalog", null, null, null, "https://nanobananapro.cloud/api/docs", "Comparable USD image price unconfirmed.", null, null]
]

export function seedSupplierResearch(db: DatabaseSync) {
  db.exec(`CREATE TABLE IF NOT EXISTS image_supplier_scores (
    version TEXT NOT NULL, model TEXT NOT NULL, supplier TEXT NOT NULL, offer TEXT NOT NULL,
    price INTEGER NOT NULL, scale INTEGER NOT NULL, resale INTEGER NOT NULL, value INTEGER NOT NULL,
    resale_with_agreement INTEGER,
    overall REAL GENERATED ALWAYS AS ((price + scale + 2 * resale + value) / 5.0) VIRTUAL,
    overall_with_agreement REAL GENERATED ALWAYS AS ((price + scale + 2 * resale_with_agreement + value) / 5.0) VIRTUAL,
    PRIMARY KEY (version, model, supplier, offer),
    FOREIGN KEY (version, model, supplier, offer) REFERENCES image_supplier_offers (version, model, supplier, offer)
  )`)
  const saveOffer = db.prepare(`INSERT OR IGNORE INTO image_supplier_offers
    (version, model, supplier, offer, status, usd_1k, usd_2k, usd_4k, source, note)
    VALUES ('v0.03', 'Nano Banana Pro', ?, ?, ?, ?, ?, ?, ?, ?)`)
  const saveScores = db.prepare(`INSERT OR IGNORE INTO image_supplier_scores
    (version, model, supplier, offer, price, scale, resale, value, resale_with_agreement)
    VALUES ('v0.03', 'Nano Banana Pro', ?, ?, ?, ?, ?, ?, ?)`)
  for (const [supplier, offer, usd1k, usd2k, usd4k, source, note, scores, resaleWithAgreement] of offers) {
    saveOffer.run(supplier, offer, scores ? 'research' : 'watchlist', usd1k, usd2k, usd4k, source, note)
    if (scores) saveScores.run(supplier, offer, ...scores, resaleWithAgreement)
  }
}
