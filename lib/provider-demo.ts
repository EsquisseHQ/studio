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

export function demoOptions(example=false):RouteOption[] {
  const options:RouteOption[]=[]
  for(const entry of example ? samples.map(sample=>({...sample,checked:new Date().toISOString()})) : demoConnections()) {
    const provider=samples.find(p=>p.provider===entry.provider)!.name
    const base={provider,checked:Date.parse(entry.checked),expires:Infinity,balance:entry.balance}
    if(provider==='OpenRouter') {
      options.push({...base,kind:'models',model:'Claude Sonnet 5.5',unit:'1K in + 1K out',id:'claude-sonnet-5-5-max',price:.012,quality:51.96,agentic:1804.28},
        {...base,kind:'models',model:'GPT-6.2 Astra',unit:'1K in + 1K out',id:'gpt-6-2-astra-max',price:.048,quality:null,agentic:1637.72},
        {...base,kind:'models',model:'Gemini 4 Neon',unit:'1K in + 1K out',id:'gemini-4-neon-xhigh',price:.018,quality:59.10,agentic:1692.37})
    } else {
      const fal=provider==='fal'
      options.push({...base,kind:'image',id:'seedream',model:'Seedream 5.5',unit:'1 image · 1K · 1:1',price:fal ? .03:.04,quality:1024},
        {...base,kind:'image',id:'nano',model:'Nano Banana Pro',unit:'1 image · 4K · 1:1',price:fal ? .25:.216,quality:4096},
        {...base,kind:'video',id:'seedance',model:'Seedance 2.5',unit:'5 s · 720p · 16:9',price:fal?1.7:1.62,quality:720},
        {...base,kind:'video',id:'wan',model:'Happy Wan',unit:'5 s · 1080p · 16:9',price:fal?1.8:1.9,quality:1080})
      if(fal) options.push({...base,kind:'audio',id:'eleven-v3',model:'ElevenLabs v3',unit:'1,000 characters',price:.1,quality:null})
    }
  }
  // Timings belong exclusively to these fixtures. No live latency is inferred.
  const timings:Record<string,[number,number]>={
    seedream:[3800,5400],nano:[9600,8100],seedance:[48000,38000],wan:[35000,42000]
  }
  const single:Record<string,number>={'eleven-v3':1900,'claude-sonnet-5-5-max':3100,'gpt-6-2-astra-max':2100,'gemini-4-neon-xhigh':2400}
  for(const option of options)option.latencyMs=timings[option.id]?.[option.provider==='fal'?1:0]??single[option.id]
  for(const option of options.filter(o=>o.id==='nano')) {
    const fal=option.provider==='fal'
    for(const size of [1,2])options.push({...option,id:'nano-'+size,unit:'1 image · '+size+'K · 1:1',
      quality:1024*size,price:fal ? .12 : .08,latencyMs:fal?2900:4400})
  }
  if(example) {
    const base={provider:'Esquisse',checked:Date.now(),expires:Infinity,balance:50}
    for(const option of options.filter(o=>o.provider==='WaveSpeed'||o.kind==='models'||o.kind==='audio')) {
      options.push({...option,...base,price:option.id==='seedream' ? .05 : option.price*1.3,latencyMs:option.latencyMs!+800})
    }
  }
  return options
}
