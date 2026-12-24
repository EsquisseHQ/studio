'use client'
import { useCopy } from '../i18n'
import { useState } from 'react'
import { CommunityIcon as Icon } from '../community/icons'
import { samples } from '../../lib/shot-catalog'
import { packPath, type CreatorPack } from '../../lib/creator-packs'

export function useText(){
  return useCopy()
}
export function shotFor(id:string){return samples.find(s=>s.id===id)!}
export function coverOf(pack:CreatorPack){return shotFor(pack.cover||pack.items[0]?.shot||'chrome').image}
export function countOf(pack:CreatorPack){return pack.items.length+(pack.resources?.length||0)}
export async function packs<T>(input?:object, id?:string):Promise<T>{
  const response=await fetch('/api/packs'+(id?'?id='+encodeURIComponent(id):''),input?
    {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)}:{cache:'no-store'})
  if(!response.ok)throw Error(String(response.status))
  return response.json()
}
export function Share({id}:{id:string}){
  const t=useText()
  const [status,set]=useState('')
  return <><button className="pk-button" onClick={async()=>{
    const link=location.origin+packPath(id)
    try{await navigator.clipboard.writeText(link);set('ok');setTimeout(()=>set(''),1900)}
    catch{set(link)}
  }}><Icon name={status==='ok'?'check':'share'}/>{status==='ok'?t('Copied','Copié'):t('Copy link','Copier le lien')}</button>
    {status&&status!=='ok'&&<input aria-label={t('Pack link','Lien du pack')} readOnly onFocus={e=>e.target.select()} value={status}/>}</>
}
