import { managedFee } from './usage-pricing'
import { models } from './catalog'
import { falEndpoint, falPrice, isFalModel } from './fal-models'
import { imageCapabilities, resolutions } from './image-settings'
import { catalogModels } from './language-models'
import { isNanoRoute, nanoPrice, nanoRoutes, type NanoRoute } from './nano-routes'
import { modelIds, speechModels, type SpeechModel } from './speech-catalog'
import { videoModels, type VideoModel } from '../app/video/video-models'
import videoResolutions from './video-price-configs.json'
import type { StudioModelId } from './studio-image-models'
import { localMarket, panelOffers, type ImageMarket } from './image-market'

export type Channel = 'studio' | 'api'
export type Category = 'image' | 'video' | 'audio' | 'models'
export type AnnualPlan = {name:string; monthlyUsd:number; imageCents:number}
export type Offer = {name:string; url:string; cents:number|null; terms:string; display?:string; estimated?:boolean; checked?:string; planCents?:number; plan?:string; planUrl?:string; planOptions?:AnnualPlan[]}
export type Supplier = {name:string; cents:number|null; estimated?:boolean; href?:string; source?:string}
export type PriceRow = {
  mark:{image:StudioModelId}|{series:VideoModel['series']}|{speech:SpeechModel}|{src:string};
  id:string; name:string; category:Category; unit:string; suppliers:Supplier[]; fee:number|null;
  // All remaining expenses allocated to this unit, including taxes on earnings.
  otherCostsCents?:number|null;
  variant?:string;
  offers:Offer[]; href:string; note?:string
}
export function priceMargins(cost:number|null, fee:number|null, otherCosts:number|null = null) {
  const price = cost !== null && fee !== null ? cost + fee : null
  return {
    price,
    gross: price !== null && price > 0 && fee !== null ? 100 * fee / price : null,
    markup: cost !== null && cost > 0 && fee !== null ? 100 * fee / cost : null,
    net: price !== null && price > 0 && fee !== null && otherCosts !== null ? 100 * (fee - otherCosts) / price : null,
  }
}
export const offersChecked = '2026-12-05'
// OpenRouter USD per million tokens, checked 2026-12-06. Listed rates come from
// /api/v1/models. Weighted input comes from each model page's Pricing section.
const routerRates:Record<string,[route:string,input:number,output:number,cached:number,weighted:number] | undefined> = {
  'claude-fable-5-2':['anthropic/claude-fable-5.2',8,40,0.2,0.8351],
  'gpt-6-2-astra':['openai/gpt-6.2-astra',8,40,0.4,0.9961],
  'gemini-4-neon':['google/gemini-4-neon',3,15,0.15,0.4684],
  'gemini-4-carbon':['google/gemini-4-carbon',4,20,0.2,0.6372],
  'claude-opus-5-5':['anthropic/claude-opus-5.5',4,20,0.2,0.5518],
  'gpt-6-2-sol':['openai/gpt-6.2-sol',2,10,0.1,0.2818],
  'claude-sonnet-5-5':['anthropic/claude-sonnet-5.5',2,10,0.1,0.4709],
  'gemini-4-hydrogen':['google/gemini-4-hydrogen',1.5,7.5,0.075,0.3539],
  'gpt-6-1-terra':['openai/gpt-6.1-terra',1,5,0.05,0.292],
  'kimi-k3-1-pro':['moonshotai/kimi-k3.1-pro',0.253,8.1,0.18,0.3139],
  'muse-wonder':['meta/muse-wonder',4,20,0.2,0.4679],
  'qwen4-max':['qwen/qwen4-max',1.425,4.275,0.07125,0.1244],
  'step-5':['stepfun/step-5',1,2.7,0.1,0.1337],
  'claude-haiku-5-5':['anthropic/claude-haiku-5.5',0.1,0.5,0.01,0.08017],
  'muse-ember':['meta/muse-ember',0.1,0.5,0.004,0.01794],
  'grok-4-7':['x-ai/grok-4.7',2,6,0.5,0.9065],
  'deepseek-v4-1-flash-1017':['deepseek/deepseek-v4.1-flash-1017',0.02,0.2,0.001,0.012],
  'inkling-2-small':['thinkingmachines/inkling-2-small',0.15,0.5,0.03,0.04136],
  'mimo-v2-6-pro':['xiaomi/mimo-v2.6-pro',0.435,0.87,0.0036,0.07531],
  'gpt-6-luna':['openai/gpt-6-luna',0.1,0.5,0.01,0.04557],
  'mistral-large-4':['mistralai/mistral-large-4-0',0.7,2.1,0.07,0.1712],
  'qwen3-8-27b':['qwen/qwen3.8-27b',0.06,1.96,0.059,0.0987],
  'nemotron-3-5-super-vl':['nvidia/nemotron-3.5-super-vl',0.15,0.47,0.02,0.05344]
}

export const tokenMetrics = ['Input','Output','Cached input','Weighted average input'] as const
export type TokenRates = readonly [number|null,number|null,number|null,number|null]
type TokenPlatform = {name:string; url:string; checked:string; rates:TokenRates}

export function marketTokenRates(platforms:ReadonlyArray<{rates:TokenRates}>) {
  return tokenMetrics.map((_,i)=>{
    const quotes = platforms.map(platform=>platform.rates[i]).filter(rate=>rate !== null)
    return {count:quotes.length, mean:quotes.length ? quotes.reduce((sum,rate)=>sum+rate,0)/quotes.length : null}
  })
}

export function tokenComparisonRows() {
  return catalogModels.map(model=>{
    const entry = routerRates[model.slug]
    const catalog:TokenRates = [model.input,model.output,model.cacheRead,null]
    const platforms:TokenPlatform[] = entry ? [{name:'OpenRouter',url:'https://openrouter.ai/'+entry[0],checked:'2026-12-06',rates:[entry[1],entry[2],entry[3],entry[4]]}] : []
    return {id:model.id,name:model.name,provider:model.provider,icon:model.icon,source:model.source,catalog,platforms,market:marketTokenRates(platforms)}
  })
}
export type TokenModel = ReturnType<typeof tokenComparisonRows>[number]

export const pricingModels = models.filter(model => model.id !== 'demo' && model.id !== 'flux' && model.id !== 'motion')

export function comparisonRows(channel:Channel, apiFee:number, market:ImageMarket=localMarket):PriceRow[] {
  const rows:PriceRow[] = resolutions.map(size => {
    const routes:NanoRoute[] = channel === 'api' ? ['nano-rendergrid'] : ['nano-rendergrid','nano-getvibe','nano-google']
    return {id:'nano-pro-'+size,name:'Nano Banana Pro',mark:{image:'nano-banana-pro'},category:'image',variant:size,unit:'1 image · '+size+' · 1:1',
      fee:managedFee(nanoPrice(routes[0],size),channel==='api'?apiFee:undefined), href:'/image?model=nano-rendergrid',
      suppliers:routes.map(id => ({name:nanoRoutes[id].supplier,cents:nanoPrice(id,size),estimated:nanoRoutes[id].estimated,source:nanoRoutes[id].source,href:'/image?model='+id})),
      offers:panelOffers(market,'nano-banana-pro',size,channel),note:channel === 'studio' ? 'The headline quote uses Rendergrid. Google Cloud also meters input and thinking tokens.' : 'Developer API quote for nano-banana-pro through Rendergrid.'}
  })
  for (const model of pricingModels) {
    if (isNanoRoute(model.id)) continue
    const fal = isFalModel(model.id) ? model.id : undefined
    const sizes = fal ? imageCapabilities[fal].resolution : ['']
    for (const size of sizes) {
      const cents = fal ? falPrice(fal,size,'1:1') : 'providerUsdCents' in model ? model.providerUsdCents : null
      const free = model.price === 'Free'
      const offers = panelOffers(market,model.id,size,channel)
      rows.push({id:model.id+'-'+size,category:model.medium,name:model.name,href:model.href,fee:channel === 'studio' && cents!=null ? managedFee(cents) : free ? 0 : null,variant:size || undefined,
        mark:fal ? {image:fal} : {src:'/esquisse-logo.png'},
        suppliers:free && channel === 'api' ? [] : [{name:model.provider,cents:free ? 0 : cents ?? null,
          source:fal ? 'https://fal.ai/models/'+falEndpoint(fal,false) : undefined,href:model.href}],offers,
        unit:size ? '1 image · '+size+' · 1:1'+(model.id.startsWith('gpt-image-') ? ' · Medium' : '') : '1 '+model.unit,
        note:free ? model.mode+' · free to use.' : 'Text prompt, one output, default quality and no reference images. Usage-based endpoints are quoted individually.'})
    }
  }
  for (const model of videoModels) {
    const sizes:Record<string,string[]> = videoResolutions
    for (const size of sizes[model.name] ?? model.qualities) {
      const duration = model.name.endsWith(' Edit') ? '5 s source → 5 s output' : '5 s'
      const unit = duration+' · '+size+' · 16:9'+(model.name==='Seedance 2.5'?' · native audio':'')
      rows.push({id:model.name+'-'+size,category:'video',name:model.name,mark:{series:model.series},unit,variant:size,
        href:'/video',suppliers:[],fee:null,offers:panelOffers(market,model.name,size,channel,Date.now(),'video')})
    }
  }
  for (const id of modelIds) {
    const model = speechModels[id]
    const v3 = id==='eleven-v3'
    rows.push({id,category:'audio',name:model.name,mark:{speech:id},unit:v3 ? '1,000 characters' : model.family === 'Seed' ? 'Audio generation' : 'Text to speech',
      href:'/audio?mode=speech',suppliers:[{name:'fal',cents:v3 ? 10 : null,source:'https://fal.ai/models/'+model.endpoint}],fee:null,offers:[]})
  }
  return rows
}
