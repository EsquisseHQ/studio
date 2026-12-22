export type HermesPlugin = {
  name:string
  description:string
  category:string
  tier:string
  maintainer:string
}

// Only listing metadata crosses into Régie. Keep installation and external URLs out.
export function readHermesCatalog(data:unknown):HermesPlugin[] {
  if(!data || typeof data!=='object' || !('entries' in data) || !Array.isArray(data.entries)) return []
  const entries = new Map<string,HermesPlugin>()
  for(const entry of data.entries) {
    if(!entry || typeof entry!=='object') continue
    const {name,description,category,tier,maintainer} = entry
    if(typeof name!=='string' || !/^[a-z0-9][a-z0-9._-]{0,99}$/i.test(name) || typeof description!=='string') continue
    entries.set(name,{
      name, description:description.length>320 ? description.slice(0,319)+'…' : description,
      category:typeof category==='string' && /^[a-z-]{1,32}$/.test(category) ? category[0].toUpperCase()+category.slice(1) : 'General',
      tier:['official','verified','community'].includes(tier) ? tier : '',
      maintainer:typeof maintainer==='string' ? maintainer.slice(0,100) : ''
    })
  }
  return [...entries.values()]
}
