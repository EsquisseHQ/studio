import type { DatabaseSync } from 'node:sqlite'
import { nanoRoutes, supplierVersion } from './nano-routes'
import { seedSupplierResearch } from './supplier-research-v003'

// Research snapshot, 2026-11-30. A null USD price means the size-specific rate was not established.
type Offer = [supplier: string, offer: string, usd1k: number | null, usd2k: number | null, usd4k: number | null, source: string, note?: string]
const candidates: Offer[] = [
  ["APIMart","Ext Gold",0.02,0.02,0.03,"https://apimart.ai/model/nano-banana-pro","Resale requires authorization."],
  ["APIMart","Official",0.107,0.107,0.192,"https://apimart.ai/model/nano-banana-pro","Token estimate."],
  ["reAPI","Default",0.025,0.025,0.03,"https://reapi.ai/models/gemini-3-pro-image-preview"],
  ["reAPI","Official",0.108,0.108,0.192,"https://reapi.ai/models/gemini-3-pro-image-preview"],
  ["ArgoLink","Standard",0.03,0.03,0.03,"https://argolink.io/en/models/nano-banana-pro"],
  ["Astral Nexus","Standard",0.04,0.06,0.1,"https://astralgames.ai/model/google/nano-banana-pro"],
  ["Kinovi","Standard",0.067,0.067,0.12,"https://dev.kinovi.ai/docs/models/nanobanana-pro"],
  ["BetterToken","Standard",0.05,0.07,0.08,"https://bettertoken.ai/en/nano-banana-pro-api/"],
  ["APIYI","Flat rate",0.09,0.09,0.09,"https://docs.apiyi.com/en/api-capabilities/nano-banana-pricing"],
  ["APIYI","Metered estimate",0.075,0.075,null,"https://docs.apiyi.com/en/api-capabilities/nano-banana-pricing"],
  ["Kie.ai","Standard",0.09,0.09,0.12,"https://kie.ai/nano-banana-pro"],
  ["LaoZhang","Standard",0.09,0.09,0.09,"https://blog.laozhang.ai/en/posts/nano-banana-pro-pricing"],
  ["PiAPI","Standard",0.105,0.105,0.18,"https://piapi.ai/docs/gemini-api/nano-banana-pro"],
  ["CheaperGen","Standard",0.1197,0.1197,0.1995,"https://cheapergen.com/models/google/nano-banana-pro/api"],
  ["WaveSpeedAI","Standard",0.126,0.126,0.216,"https://wavespeed.ai/models/google/nano-banana-pro/edit"],
  ["EvoLink","Standard",0.126,0.126,0.224,"https://evolink.ai/nano-banana-pro","Inputs and thinking billed separately."],
  ["Google Cloud","Flex / Batch",0.067,0.067,0.12,"https://cloud.google.com/model-garden/pricing","Deferred processing, output estimate only."],
  ["OpenRouter","Standard",0.134,0.134,0.24,"https://openrouter.ai/google/gemini-3-pro-image","Output estimate."],
  ["fal","Standard",0.15,0.15,0.3,"https://fal.ai/models/fal-ai/nano-banana-pro/edit"],
  ["Replicate","Standard",0.15,0.15,0.3,"https://replicate.com/google/nano-banana-pro"],
  ["Prodia","Standard",0.15,0.15,0.3,"https://docs.prodia.com/reference/pricing/"],
  ["Runway","Standard",0.2,0.2,0.4,"https://docs.dev.runwayml.com/guides/pricing/"],
  ["Atlas Cloud","Developer",null,null,null,"https://www.atlascloud.ai/models/google/nano-banana-pro/text-to-image-developer","Listed at $0.049. Use /calculate for the selected parameters."],
  ["Runware","Standard",null,null,null,"https://runware.ai/docs/models/google-nano-banana-pro","From $0.138."],
  ["Magnific / Freepik","Credits",null,null,null,"https://www.freepik.com/ai/docs/ai-image-generator-credits","75 / 75 / 150 credits. USD varies by contract."],
  ["Nereo","Standard",null,null,null,"https://www.nereo.io/nano-banana-api","4K is upscaled from 2K."]
]

export function seedSuppliers(db: DatabaseSync) {
  db.exec(`CREATE TABLE IF NOT EXISTS image_supplier_offers (
    version TEXT NOT NULL, model TEXT NOT NULL, supplier TEXT NOT NULL, offer TEXT NOT NULL,
    status TEXT NOT NULL, usd_1k REAL, usd_2k REAL, usd_4k REAL, source TEXT NOT NULL, note TEXT NOT NULL,
    PRIMARY KEY(version,model,supplier,offer))`)
  db.exec(`CREATE TABLE IF NOT EXISTS image_supplier_channels (
    version TEXT NOT NULL, supplier TEXT NOT NULL, studio TEXT NOT NULL, api TEXT NOT NULL,
    evidence TEXT, PRIMARY KEY(version,supplier))`)
  const insert = db.prepare('INSERT OR IGNORE INTO image_supplier_offers VALUES (?,?,?,?,?,?,?,?,?,?)')
  db.exec('BEGIN IMMEDIATE')
  try {
    const save = (status: string, [supplier, offer, p1, p2, p4, source, note = '']: Offer) =>
      insert.run(supplierVersion, 'Nano Banana Pro', supplier, offer, status, p1, p2, p4, source, note)
    for (const candidate of candidates) save('research', candidate)
    for (const route of Object.values(nanoRoutes)) save('pilot', [route.supplier, 'Standard', route.standardCents / 100,
      route.standardCents / 100, route.fourKCents / 100, route.source, route.supplier === 'GetVibe White' ? 'Estimated USD per image.' : route.estimated ? 'Image output only. Input and thinking are additional.' : 'Fixed per image.'])
    const policy = db.prepare('INSERT OR IGNORE INTO image_supplier_channels VALUES (?,?,?,?,?)')
    policy.run(supplierVersion,'Rendergrid','enabled','enabled','https://rendergrid.io/legal/terms')
    policy.run(supplierVersion,'Google Cloud','enabled','under_review','https://cloud.google.com/terms')
    policy.run(supplierVersion,'GetVibe White','enabled','under_review','https://getvibeapi.com/legal/terms')
    db.prepare(`INSERT OR IGNORE INTO image_supplier_channels
      SELECT DISTINCT version,supplier,'under_review','under_review',NULL FROM image_supplier_offers WHERE version=?`).run(supplierVersion)
    seedSupplierResearch(db)
    db.exec('COMMIT')
  } catch (error) { db.exec('ROLLBACK'); throw error }
}
