import { managedPrice } from '../../../lib/usage-pricing'
import { mediaNames, models } from '../../../lib/catalog'
import { imageFeatures, imageToolUrl } from '../../../lib/image-tools'
import { catalogModels, playgroundUrl } from '../../../lib/language-models'
import { videoModels } from '../../video/video-models'

export const categories = ['Image', 'Video', 'Workflow', 'Audio', 'Models'] as const
export type Category = typeof categories[number]
export type Entry = {id:string; name:string; category:Category; provider:string; description:string; art:string; href:string; rate:string; supplierCents?:number; unit?:string}

const artwork = ['portrait', 'wave', 'chrome', 'concrete', 'iris', 'coupe']
const studyArt = (name:string) => '/studies/' + name + '.webp'
const seriesArt = {Seedance:'wave', MAGI:'coupe', Kling:'concrete', 'Gemini Omni Flash':'iris', Wan:'chrome'}
const seriesProvider = {Seedance:'ByteDance', MAGI:'Sand AI', Kling:'Kling', 'Gemini Omni Flash':'Google', Wan:'Alibaba'}
export const providerMarks: Record<string,string> = {
  ...Object.fromEntries(catalogModels.map(model=>[model.provider,'/model-creators/'+model.icon])),
  ByteDance:'/model-creators/bytedance.svg',
  'Black Forest Labs':'/model-creators/flux.svg', Google:'/model-creators/google.svg', Esquisse:'/esquisse-logo.png',
  'Google Cloud':'/competitors/cloud.google.com.png', 'GetVibe White':'/competitors/getvibeapi.com.png',
  Rendergrid:'/competitors/rendergrid.io.png', fal:'/competitors/fal.ai.png',
}

const featuredDescriptions:Record<string,string> = {
  'nano-rendergrid':'Generate or edit an image with Nano Banana Pro via Rendergrid.',
  demo:'Test lighting and framing on a perfume photograph.',
  'Seedance 2.5':'Plan a 4–30 second shot with visual references up to 4K.',
  'Wan 3.0 Prime':'Direct camera moves for a 2–30 second shot up to 1080p.',
  'MAGI-2':'Frame a 4–30 second clip in 720p or 1080p across six aspect ratios.',
  'Kling 4.0':'Set the first and last frames of a 3–30 second video.',
}

export const entries: Entry[] = [
  ...models.map((model,i) => ({
    ...model, category:mediaNames[model.medium], description:featuredDescriptions[model.id] ?? model.description,
    art:model.provider === 'fal' ? studyArt(artwork[i % artwork.length]) : model.art,
    supplierCents:'providerUsdCents' in model && model.providerUsdCents!=null?managedPrice(model.providerUsdCents):undefined,
    rate:model.price.includes('$') ? 'Supplier · ' + model.price + ' / ' + model.unit : model.price,
  })),
  ...videoModels.map(model => ({
    id:model.name, name:model.name, category:'Video' as const, provider:seriesProvider[model.series],
    description:featuredDescriptions[model.name] ?? (model.seconds
      ? 'Compose a ' + model.seconds.join('–') + ' second shot in ' + model.qualities.join(' / ') + '.'
      : 'Prepare a video edit using the source clip and a prompt.'),
    art:studyArt(seriesArt[model.series]), href:'/video?model=' + encodeURIComponent(model.name), rate:'Local draft',
  })),
  ...imageFeatures.map((tool,i) => ({
    id:tool.id, name:tool.name, category:'Workflow' as const, provider:'Esquisse',
    description:tool.hint, art:studyArt(artwork[i % artwork.length]), href:imageToolUrl(tool.id), rate:'Local editor',
  })),
  ...catalogModels.map(model=>({
    id:model.id, name:model.name, category:'Models' as const, provider:model.provider,
    description:model.effort ? 'LLM · '+model.effort+' effort' : 'LLM',
    art:'/model-creators/'+model.icon, href:playgroundUrl(model.id), rate:'Catalog',
  })),
]
