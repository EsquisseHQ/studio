export const priorities = {manual:'Manual',cost:'Lowest cost',quality:'Highest quality',availability:'Availability'} as const
export type Priority = keyof typeof priorities
export const tasks = {auto:'Detect from prompt',models:'Chat',image:'Image',video:'Video',audio:'Speech'}
export type Task = keyof typeof tasks
export type RouteOption = {
  provider:string; checked:number; expires:number; balance:number
  kind:Exclude<Task,'auto'>; model:string; id:string; unit:string
  price:number; quality:number|null
}
export type Decision = {provider?:string; detail:string; modelId?:string}
const usd = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:7})
const normalize=(text:string)=>text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[-_]/g,' ')
function detect(text:string):Exclude<Task,'auto'> {
  if (/\b(explain|write|script|prompt|expliquer?|ecris|redige|analyse|analyze|storyboard)\b/.test(text)) return 'models'
  if (/\b(video[s]?|clip|animate|animation|anime|seedance|kling|wan|magi)\b/.test(text)) return 'video'
  if (/\b(voiceover|voice over|voix|speech|tts|narration|elevenlabs)\b/.test(text)) return 'audio'
  if (/\b(images?|photo[s]?|illustration|portrait|draw|dessine|affiche|seedream|nano banana)\b/.test(text)) return 'image'
  return 'models'
}

// This chooses a preview locally. No prompt or attachment is sent to a provider.
export function chooseRoute(options:RouteOption[],priority:Priority,task:Task,prompt:string,primary:string,now=Date.now()):Decision {
  const text=normalize(prompt)
  const kind=task==='auto'?detect(text):task
  const size=text.match(/\b(?:[0-9](?:\.5)?k|\d{3,4}p)\b/)?.[0]
  const entries=options.filter(o=>o.kind===kind)
  const named=entries.filter(o=>text.includes(normalize(o.model))).sort((a,b)=>b.model.length-a.model.length)[0]
  const candidates=entries.filter(o=>{
    if (kind==='models' && primary!=='auto' && primary!==o.id) return false
    if (named && named.model!==o.model) return false
    if ((kind==='video'||kind==='image') && size && !o.unit.toLowerCase().split(' · ').includes(size)) return false
    if (kind==='video' && /\bedit\b/i.test(o.model)!==/\bedit\b/.test(text)) return false
    return o.expires>now && o.checked<=now && now-o.checked<86400000 && o.balance>=o.price && o.balance>0
  })
  const best=candidates.sort((a,b)=>{
    if (priority==='availability' && a.checked!==b.checked) return b.checked-a.checked
    if (priority==='quality' && a.quality!==b.quality) return (b.quality??-1)-(a.quality??-1)
    return a.price-b.price || b.checked-a.checked || a.model.localeCompare(b.model) || a.provider.localeCompare(b.provider)
  })[0]
  if (!best) return {detail:tasks[kind]+' · No eligible route. Check model, rates and balances.'}
  const reason=priority==='quality' ? best.quality===null?'Quality unknown · lowest cost':kind==='models'?'Benchmark '+best.quality.toFixed(1):'Highest resolution'
    :priority==='availability'?'Latest balance check':'Lowest cost'
  return {provider:best.provider,modelId:kind==='models'?best.id:undefined,
    detail:[best.model,best.unit,reason,'≈ '+usd.format(best.price*1.125)+' incl. 12.5%'].join(' · ')}
}
