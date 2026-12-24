import { managedPrice } from './usage-pricing'
import { nanoRoutes } from './nano-routes'
import { falIds, falModels, falPrice } from './fal-models'
import { money } from './types'

export const fluxProviderCents = 4
export const trialFeeCents = 1
export const fluxPrice = money(managedPrice(fluxProviderCents), 'USD')
export const mediaNames = {image: 'Image', video: 'Video', audio: 'Audio'} as const
export type Medium = keyof typeof mediaNames

export const models = [
  ...falIds.map(id => {
    const {name,description} = falModels[id]
    const cents = falPrice(id,'1K','1:1')
    return {id, name, description, medium:'image', provider:'fal', mode:'Local pilot',
      unit:'image', output:'PNG, JPEG, WebP', price:cents === null ? 'Usage-based' : money(managedPrice(cents),'USD'),
      ...(cents === null ? {} : {providerUsdCents:cents}), href:'/image?model=' + id, art:'/studies/iris.webp'} as const
  }),
  {id: 'demo', name: 'Esquisse Demo', medium: 'image', provider: 'Esquisse', mode: 'Simulator', description: 'Explore lighting and framing variations on a perfume photograph.', output: 'PNG, JPEG, WebP', unit: 'image', price: 'Free', href: '/image?model=demo', art: '/atelier.webp'},
  {id: 'flux', name: 'FLUX 1.1 [pro]', medium: 'image', provider: 'Black Forest Labs', mode: 'API · BFL key', description: 'Generate square, portrait or landscape images from a text prompt.', output: 'PNG, JPEG, WebP', unit: 'image', providerUsdCents: fluxProviderCents, price: fluxPrice, href: '/image?model=flux', art: '/studies/portrait.webp'},
  ...(Object.keys(nanoRoutes) as (keyof typeof nanoRoutes)[]).map(id => {
    const route = nanoRoutes[id]
    return {id, medium: 'image', name: 'Nano Banana Pro · ' + route.supplier, provider: route.supplier,
      mode: 'Local pilot', description: 'Generate or edit images with Google Nano Banana Pro via ' + route.supplier + '.',
      output: 'PNG, JPEG, WebP', unit: 'image', providerUsdCents: route.standardCents,
      price: (route.estimated ? 'From ' : '') + money(managedPrice(route.standardCents), 'USD'), href: '/image?model=' + id, art: '/studies/iris.webp'} as const
  }),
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
