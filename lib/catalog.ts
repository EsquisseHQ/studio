import { managedPrice } from './usage-pricing'
import { museModel, museSupplier, studioImageModels } from './studio-image-models'
import { money } from './types'

export const fluxProviderCents = 4
export const trialFeeCents = 1
export const fluxPrice = money(managedPrice(fluxProviderCents), 'USD')
export const mediaNames = {image: 'Image', video: 'Video', audio: 'Audio'} as const
export type Medium = keyof typeof mediaNames

export const models = [
  {...museModel,medium:'image',provider:museSupplier,mode:'Image Studio',unit:'image',output:'PNG',
    price:money(museModel.cents,'USD'),providerUsdCents:museModel.cents,href:'/image?model='+museModel.id},
  ...studioImageModels.map(({id,name,description,art,cents}) => ({
    id, name, description, art, medium:'image', provider:'Esquisse', mode:'Simulator',
    unit:'image', output:'PNG, JPEG, WebP', price:'Free', providerUsdCents:cents, href:'/image?model='+id
  } as const)),
  {id: 'motion', name: 'Motion Studies', medium: 'video', provider: 'Esquisse', mode: 'Local studies', description: 'Preview and export precomposed camera shots.', output: 'MP4', unit: 'shot', price: 'Free', href: '/video', art: '/studies/coupe.webp'},
  {id: 'sound', name: 'Sound Studies', medium: 'audio', provider: 'Esquisse', mode: 'Local studies', description: 'Listen to synth loops and download them as WAV files.', output: 'WAV', unit: 'loop', price: 'Free', href: '/audio', art: '/studies/chrome.webp'}
] as const
export type CatalogEntry = typeof models[number]
export const studies = {
  video: [
    {id:'coupe', name:'Final Turn', detail:'Tracking shot', art:'coupe'},
    {id:'concrete', name:'Vanishing Point', detail:'Zoom in', art:'concrete'},
    {id:'wave', name:'At Water Level', detail:'Zoom out', art:'wave'}
  ],
  audio: [
    {id:'pulse', name:'Analog Midnight', detail:'Pulse · 120 BPM', art:'chrome'},
    {id:'glass', name:'Frosted Glass', detail:'Chimes · 90 BPM', art:'iris'},
    {id:'tide', name:'Slow Tide', detail:'Ambient pad · 60 BPM', art:'wave'}
  ]
} as const
