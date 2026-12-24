'use client'
import { useCopy } from '../i18n'
import {useState} from 'react'
import {kinds,type Resource} from '../../lib/creator-packs'
import {CommunityIcon as Icon} from '../community/icons'
import {useText} from './common'

const titles={image:'Image',video:'Video',audio:'Music',agent:'Régie',guide:'Guide',link:'Link'}
const targets={image:'/image',video:'/video',audio:'/audio?mode=music',agent:'/agent',guide:'',link:''}
export function ResourceEditor({rows,update}:{rows:Resource[];update:(rows:Resource[])=>void}){
  const ui=useCopy()
  const t=useText()
  function edit(index:number,fields:Partial<Resource>){update(rows.map((r,i)=>i===index?{...r,...fields}:r))}
  return <section className="pres-editor">
    <h3>{t('Resources','Ressources')}</h3>
    <p>{t('Add prompts, instructions and links. Write {{subject}} to create a field people can fill in.','Ajoute des prompts, des instructions et des liens. Écris {{sujet}} pour créer un champ à personnaliser.')}</p>
    <div className="pk-row">{kinds.map(kind=><button type="button" className="pk-button" disabled={rows.length>=16} key={kind} onClick={()=>update([...rows,{kind,title:'',body:''}])}><Icon name="plus"/>{titles[kind]}</button>)}</div>
    {rows.map(({title,kind,body,track},i)=><article key={i}>
      <div className="pk-head"><strong>{titles[kind]} · {i+1}</strong>
        <button type="button" aria-label={t('Remove resource ','Supprimer la ressource ')+(i+1)} onClick={()=>update(rows.filter((_,index)=>index!==i))}><Icon name="close"/></button>
      </div>
      <input aria-label={t('Resource name','Nom de la ressource')} required value={title} placeholder={t('Resource name','Nom de la ressource')} maxLength={80} onChange={e=>edit(i,{title:e.target.value})}/>
      {kind==='link'?<input type="url" pattern="https://.+" aria-label="URL" value={body} placeholder="https://" required maxLength={2000} onChange={e=>edit(i,{body:e.target.value})}/>:
        <textarea required aria-label={kind==='guide'?ui("Guide"):ui("Prompt")} value={body} placeholder={kind==='guide'?t('Steps and instructions','Étapes et instructions'):t('Write your prompt…','Écris ton prompt…')} maxLength={2000} onChange={e=>edit(i,{body:e.target.value})}/>}
      {kind==='audio'&&<><select aria-label={t('Audio reference','Référence audio')} value={track||''} onChange={e=>edit(i,{track:(e.target.value||undefined) as Resource['track']})}>
        <option value="">{t('No audio reference','Aucune référence audio')}</option><option value="pulse">{ui("Analog Midnight")}</option><option value="tide">{ui("Ocean")}</option><option value="glass">{ui("Chimes")}</option>
      </select>{track&&<audio controls src={'/media/'+track+'.wav'}/>}</>}
    </article>)}
  </section>
}

export function ResourceRow({resource,ready,claim}:{resource:Resource;ready:boolean;claim:()=>void}){
  const t=useText()
  const [values,set]=useState<Record<string,string>>({})
  const [copied,mark]=useState(false)
  const {title,kind,body,track}=resource
  const token=/\{\{([^{}\n]{1,48})\}\}/g
  const fields=kind==='link'?[]:[...new Set(Array.from(body.matchAll(token),m=>m[1]))]
  const text=body.replace(token,(match,key:string)=>Object.hasOwn(values,key)&&values[key].trim()?values[key]:match)
  const long=text.length>2000
  return <details className="pres">
    <summary><span>{titles[kind]}</span><strong>{title}</strong><Icon name="down"/></summary>
    {kind==='link'?<a href={body} target="_blank" rel="noopener noreferrer nofollow">{body} ↗</a>:<>
      {track&&<audio controls preload="none" src={'/media/'+track+'.wav'}/>}
      {!!fields.length&&<div className="pres-vars">{fields.map(name=><label key={name}>{name}
        <input placeholder={name} maxLength={180} onChange={e=>set({...values,[name]:e.target.value})}/></label>)}</div>}
      <p>{text}</p>
      <div className="pk-row">
        {targets[kind]&&(ready?long?<small>{t('Shorten the prompt to 2,000 characters.','Réduis le prompt à 2 000 caractères.')}</small>:
          <a className="pk-primary" href={targets[kind]+'#prompt='+encodeURIComponent(text)}><Icon name="open"/>{t('Open in ','Ouvrir dans ')}{titles[kind]}</a>:
          <button className="pk-primary" onClick={claim}><Icon name="download"/>{t('Import to use','Importer pour utiliser')}</button>)}
        <button className="pk-button" onClick={async e=>{
          const p=e.currentTarget.closest('details')!.querySelector('p')!
          try{await navigator.clipboard.writeText(text);mark(true);setTimeout(()=>mark(false),1600)}
          catch{const range=document.createRange();range.selectNodeContents(p);window.getSelection()?.removeAllRanges();window.getSelection()?.addRange(range)}
        }}><Icon name={copied?'check':'copy'}/>{copied?t('Copied','Copié'):t('Copy','Copier')}</button>
      </div>
    </>}
  </details>
}
