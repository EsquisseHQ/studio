import { asset } from '../gallery'
import { loadLibrary, type LibraryImage } from '../image/reference-library'
import { readGuestRenders } from '../image/render-history'
import { savedTakes, type Take } from '../audio/speech-takes'
import { speechModels } from '../../lib/speech-catalog'
import { type Receipt } from '../../lib/types'
import { storedMedia, type StoredMedia, type MediaType } from './media-store'

export type LibraryAsset = {
  id:string; name:string; date:string; type:MediaType; model:string; src:string; download:string
  videoEdit?:StoredMedia['videoEdit']; motion?:StoredMedia['motion']
  element?:boolean; enhanced?:boolean; favorite?:boolean; reference?:LibraryImage; take?:Take; receipt?:Receipt
}
export type AssetState = {favorite?:boolean; downloaded?:boolean; trash?:boolean; projects?:string[]}
export type Project = {id:string; name:string}

export async function collectAssets(owner:string|null, objectUrl:(blob:Blob)=>string):Promise<LibraryAsset[]> {
  const receipts:Promise<Receipt[]> = owner ? fetch('/api/studio/gallery',{cache:'no-store'}).then(response => {
    if (!response.ok) throw Error('Could not load your saved renders.')
    return response.json()
  }) : Promise.resolve(readGuestRenders())
  const [images,references,media,takes,music] = await Promise.all([
    receipts,loadLibrary(owner),storedMedia(owner),savedTakes(owner),savedTakes(owner,'music')
  ])
  const byId = new Map<string,LibraryAsset>()
  for (const row of references) {
    byId.set(row.id,{id:row.id,name:row.name,date:new Date(row.created).toISOString(),type:'image',src:row.data,
      download:row.data,model:row.origin==='element' ? row.kind : 'Imported image',element:row.origin==='element',
      reference:row,favorite:row.favorite})
  }
  for (const row of images) {
    byId.set(row.id,{...byId.get(row.id),id:row.id,name:row.prompt,date:row.createdAt,type:'image',src:asset('image',row.id),
      download:asset('image',row.id,true),model:row.model,receipt:row})
  }
  for (const row of media) {
    const src = objectUrl(row.blob)
    byId.set(row.id,{...row,src,download:src,model:row.videoEdit?.engine ?? (row.enhanced ? 'Image editor' : 'Import')})
  }
  for (const row of [...takes,...music]) {
    if (!row.date || !row.audio) continue
    const src = objectUrl(row.audio)
    byId.set(row.id,{id:row.id,name:row.script,date:row.date,type:'audio',model:row.music?.model ?? speechModels[row.settings.model]?.name ?? 'Speech',
      src,download:src,take:row,favorite:row.liked})
  }
  return [...byId.values()].sort((a,b)=>b.date.localeCompare(a.date))
}

export function libraryPreferences(owner:string|null) {
  const prefix = 'esquisse.renders.' + (owner ?? 'guest') + '.'
  const states:Record<string,AssetState> = {}
  const projects:Project[] = []
  for (const key of Object.keys(localStorage)) {
    if (!key.startsWith(prefix)) continue
    try {
      const value = JSON.parse(localStorage.getItem(key)!)
      if (key.startsWith(prefix+'item.') && value) states[key.slice((prefix+'item.').length)] = value
      if (key.startsWith(prefix+'project.') && value?.name && value.id) projects.push(value)
    } catch { continue }
  }
  return {states,projects:projects.sort((a,b)=>a.name.localeCompare(b.name)),prefix}
}
