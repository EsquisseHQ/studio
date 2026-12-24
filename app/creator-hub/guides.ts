import { guides } from './articles'
export { guides }

export const home = '/creator-hub/help-center'

export const topics = {
  'getting-started': ['Getting Started', 'Your first steps in Esquisse', 'sparkle'],
  plans: ['Top-ups', 'Amounts, limits and payment previews', 'diamond'],
  credits: ['Credits', 'Wallet, currencies and usage', 'wallet'],
  billing: ['Billing', 'Receipts and payment history', 'receipt'],
  library: ['My renders', 'Files, projects and recovery', 'folder'],
  integrations: ['Integrations', 'API keys, providers and MCP', 'plug'],
  troubleshooting: ['Troubleshooting', 'Errors, pending jobs and missing credit', 'help'],
  tools: ['Tools', 'Image, video and audio workflows', 'grid'],
  models: ['Models', 'Model selection and previews', 'image'],
  account: ['Account', 'Sessions and profile settings', 'profile'],
  agents: ['Agents & API', 'Guides and requests for agents', 'keys'],
  community: ['Community', 'Shots, forum, packs and referrals', 'community'],
} as const

export type Topic = keyof typeof topics
export type Guide = {
  topic: Topic
  slug: string
  title: string
  summary: string
  keywords: string
  sections: [heading:string, text:string, example?:string][]
  action: [label:string, href:string]
}

export const guideUrl = (guide:Guide) => home+'/'+guide.topic+'/'+guide.slug
export const findGuide = ({topic,slug}:{topic:string,slug:string}) => guides.find(g=>g.topic===topic && g.slug===slug)

export function readTime(guide:Guide,pattern='{n} min read') {
  const words=[guide.summary,...guide.sections.flat()].join(' ').trim().split(/\s+/).length
  return pattern.replace('{n}',String(Math.max(1,Math.ceil(words/180))))
}

export function codeType(example:string) {
  if(example.startsWith('curl '))return 'sh'
  if(example.startsWith('{'))return 'json'
}

export function markdown(guide:Guide, origin:string, language='en', source='Source') {
  const [label,href] = guide.action
  return [
    '# '+guide.title, guide.summary,
    ...guide.sections.map(([heading,text,example])=>{
      const section='## '+heading+'\n\n'+text
      if(!example)return section
      const type=codeType(example)
      return section+'\n\n'+(type?'```'+type+'\n'+example+'\n```':'> '+example)
    }),
    '['+label+']('+new URL(href+(href===home+'/llms.txt'&&language!=='en'?'?lang='+language:''),origin).href+')',
    '['+source+']('+origin+guideUrl(guide)+')',
  ].join('\n\n')+'\n'
}
