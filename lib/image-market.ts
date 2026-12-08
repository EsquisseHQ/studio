import { z } from 'zod'
import local from './image-market-snapshot.json'
import type { Channel, Offer } from './price-comparison'

const sources = {
  'Higgsfield': ['https://higgsfield.ai/pricing.md', 'https://open.higgsfield.ai/pricing'],
  'Kie AI': ['https://kie.ai/pricing', 'https://kie.ai/pricing'],
  'fal': ['https://fal.ai/models', 'https://fal.ai/models'],
  'WaveSpeed': ['https://wavespeed.ai/pricing', 'https://wavespeed.ai/pricing'],
  'Sume': ['https://www.sume.com/pricing', 'https://www.sume.com/sume-api/pricing'],
  'Krea': ['https://www.krea.ai/pricing', 'https://www.krea.ai/app/api/pricing'],
  'OpenArt': ['https://openart.ai/pricing', 'https://openart.ai/enterprise/'],
}
const record = z.object({
  model:z.string(), size:z.string(), channels:z.array(z.enum(['studio','api'])),
  url:z.url({protocol:/^https$/}), cents:z.number().positive().nullable(), display:z.string().nullable(), terms:z.string(),
  planCents:z.number().positive().optional(), plan:z.string().optional(), planUrl:z.url({protocol:/^https$/}).optional(),
  planOptions:z.array(z.object({name:z.string().min(1),monthlyUsd:z.number().positive(),imageCents:z.number().positive()})).nonempty().optional(),
}).refine(r => r.planCents === undefined
  ? !r.plan && !r.planOptions
  : !!r.plan && r.cents === null && r.channels.length === 1 && r.channels[0] === 'studio'
    && (!r.planOptions || (r.planOptions[0].imageCents === r.planCents && r.planOptions.every(p=>p.monthlyUsd >= r.planOptions![0].monthlyUsd))))
export const schema = z.record(z.string(), z.object({checked:z.iso.datetime({offset:true}), rows:z.array(record)}))
export type ImageMarket = z.infer<typeof schema>
export const localMarket = schema.parse(local)

// Manual observations retain their own verification time across collector runs.
const manualCheck = '2026-12-06T11:59:00Z'
function nanoProReference(name:string, channel:Channel, url:string):Offer {
  const base = {name,url,checked:manualCheck,cents:null}
  if (name==='OpenArt') return {...base,display:channel==='api'?'Enterprise quote':'$13/seat/mo · annual',
    terms:channel==='api'?'Enterprise advertises API access. A public unit rate for this model is unconfirmed.':'Starter includes 4,000 credits per month. The unit cost for this configuration is unconfirmed.'}
  return {name,url,cents:null,display:'Price not found',terms:'We could not confirm a public price for this configuration. Excluded from the average.',checked:''}
}

export function panelOffers(data:ImageMarket, model:string, size:string, channel:Channel, now=Date.now(), medium:'image'|'video'='image'):Offer[] {
  const offers:Offer[] = []
  for (const [name,urls] of Object.entries(sources)) {
    const entry = data[medium==='video' ? 'video/'+name : name]
    const row = entry?.rows.find(r=>r.model===model && r.size===size && r.channels.includes(channel))
    const url = urls[channel==='api'?1:0]
    let offer:Offer
    if (row) offer = {name,url:row.url,cents:row.cents,terms:row.terms,display:row.display ?? undefined,checked:entry.checked,
      planCents:row.planCents,plan:row.plan,planUrl:row.planUrl,planOptions:row.planOptions}
    else if (model==='nano-banana-pro') offer = nanoProReference(name,channel,url)
    else if (size && model!=='demo') offer = {name,url,cents:null,display:'Price not found',terms:'No verified public price for this model, configuration and channel.',checked:''}
    else continue
    if (offer.checked) {
      const age = now-Date.parse(offer.checked)
      if (age<0 || age>86_400_000) {
        offer = {...offer,cents:null,planCents:undefined,plan:undefined,planUrl:undefined,planOptions:undefined,display:'Awaiting refresh',terms:'Last confirmed '+offer.checked+'. Excluded until verified again.'}
      }
    }
    offers.push(offer)
  }
  return offers
}
