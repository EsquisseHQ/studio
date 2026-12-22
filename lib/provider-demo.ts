import type { RouteOption } from './regie-routing'

// Public demo only. Never store credentials, user data or real balances here.
const storage='esquisse.providers.examples.v1'
const samples=[
  {provider:'wavespeed',name:'WaveSpeed',balance:150},
  {provider:'fal',name:'fal',balance:75},
  {provider:'openrouter',name:'OpenRouter',balance:30}
]
export function demoConnections() {
  let saved:Record<string,string>={}
  try {saved=JSON.parse(localStorage.getItem(storage)||'{}')??{}} catch {}
  return samples.flatMap(({provider,balance})=>{
    const checked=saved[provider]
    return typeof checked==='string' && Number.isFinite(Date.parse(checked))?
      [{provider,balance,checked,allowance:0,stale:0}]:[]
  })
}
export function changeDemo(provider:string,remove:boolean) {
  const values=Object.fromEntries(demoConnections().map(c=>[c.provider,c.checked]))
  if(remove) delete values[provider]
  else values[provider]=new Date().toISOString()
  localStorage.setItem(storage,JSON.stringify(values))
  return demoConnections()
}

export function demoOptions():RouteOption[] {
  const options:RouteOption[]=[]
  for(const entry of demoConnections()) {
    const provider=samples.find(p=>p.provider===entry.provider)!.name
    const base={provider,checked:Date.parse(entry.checked),expires:Infinity,balance:entry.balance}
    if(provider==='OpenRouter') {
      options.push({...base,kind:'models',model:'Claude Sonnet 5.5',unit:'1K in + 1K out',id:'claude-sonnet-5-5-max',price:.012,quality:51.96})
    } else {
      const fal=provider==='fal'
      options.push({...base,kind:'image',id:'seedream',model:'Seedream 5.5',unit:'1 image · 1K · 1:1',price:fal ? .03:.04,quality:1024},
        {...base,kind:'image',id:'nano',model:'Nano Banana Pro',unit:'1 image · 4K · 1:1',price:fal ? .25:.216,quality:4096},
        {...base,kind:'video',id:'seedance',model:'Seedance 2.5',unit:'5 s · 720p · 16:9',price:fal?1.7:1.62,quality:720})
      if(fal) options.push({...base,kind:'audio',id:'eleven-v3',model:'ElevenLabs v3',unit:'1,000 characters',price:.1,quality:null})
    }
  }
  return options
}
