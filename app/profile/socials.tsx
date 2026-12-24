import { useCopy } from '../i18n'
import { useState } from 'react'
import { VideoIcon } from '../video/video-media'

const socials = [
  {id:'instagram',name:'Instagram',prefix:'instagram.com/',limit:30,pattern:/^[a-z0-9_.]+$/i},
  {id:'youtube',name:'YouTube',prefix:'youtube.com/@',limit:100},
  {id:'tiktok',name:'TikTok',prefix:'tiktok.com/@',limit:24,pattern:/^[a-z0-9_.]+$/i},
  {id:'x',name:'X',prefix:'x.com/',limit:15,pattern:/^[a-z0-9_]+$/i},
  {id:'linkedin',name:'LinkedIn',prefix:'linkedin.com/in/',limit:100},
  {id:'github',name:'GitHub',prefix:'github.com/',limit:39,pattern:/^[a-z0-9-]+$/i},
  {id:'discord',name:'Discord',prefix:'@',limit:32,pattern:/^[a-z0-9_.]+$/}
] as const
export type SocialId = typeof socials[number]['id']

const icons = {
  github:'M8 21v-3c-3 1-4-1-5-2m13 5v-4c0-1-.5-2-1-2 3-.5 6-1.5 6-6 0-1.2-.5-2.5-1.5-3.5.2-1 .2-2-.2-3-1.5 0-3 .8-4 1.5a12 12 0 0 0-6.6 0C7.6 3.3 6 2.5 4.7 2.5c-.4 1-.4 2-.2 3C3.5 6.5 3 7.8 3 9c0 4.5 3 5.5 6 6-.5 0-1 1-1 2v4',
  x:'M4 3h4l12 18h-4z M20 3l-7 8M4 21l7-8',
  instagram:'M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5Z M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM17 7h.1',
  youtube:'M6 5h12a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V9a4 4 0 0 1 4-4Z M10 9l5 3-5 3z',
  tiktok:'M14 3h3c0 3 2 5 5 5v3a9 9 0 0 1-5-2v7a6 6 0 1 1-7-6v3a3 3 0 1 0 4 3z',
  linkedin:'M4 9v11M4 4h.1M9 20V9m0 5c0-6 10-7 10 0v6',
  discord:'M8 5 5 6C3 9 2 13 2 16l4 3 2-2m8-12 3 1c2 3 3 7 3 10l-4 3-2-2M7 16c3 2 7 2 10 0M8 7c2-1 6-1 8 0M8 12h.2m7.6 0h.2'
}
function SocialIcon({id}:{id:LinkId}){
  if(id==='website')return <VideoIcon name="link"/>
  return <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={icons[id]}/></svg>
}

type LinkId = SocialId|'website'
type Links = Partial<Record<LinkId,string>>
const networks = [...socials,{id:'website',name:'Website'}] as const
type Network = typeof networks[number]

function parseLink(network:Network,input=''){
  const value=input.trim()
  if(!value||/[\s\\]/.test(value))return null
  const {id}=network
  try{
    if(id==='website'||value.includes('/')){
      if(/^[a-z][a-z0-9+.-]*:/i.test(value)&&!/^https?:\/\//i.test(value))return null
      const url=new URL(/^https?:\/\//i.test(value)?value:'https://'+value)
      if(url.username||url.password||!url.hostname.includes('.')||url.hostname.split('.').some(part=>!part))return null
      if(id==='website')return {value:url.href,label:url.hostname.replace(/^www\./,''),href:url.href}
      if(id==='discord')return null
      const host=url.hostname.replace(/^www\./,'').replace(/^twitter\.com$/,'x.com')
      if(host!==network.prefix.split('/')[0]||url.port)return null
      const path=decodeURIComponent(url.pathname.slice(1).replace(/\/$/,''))
      if(id==='linkedin'&&!path.startsWith('in/'))return null
      if((id==='youtube'||id==='tiktok')&&!path.startsWith('@'))return null
      return handleLink(network,id==='linkedin'?path.slice(3):path)
    }
    return handleLink(network,value)
  }catch{return null}
}

function handleLink(network:typeof socials[number],input:string){
  const value=input.replace(/^@/,'')
  const pattern='pattern' in network?network.pattern:/^[\p{L}\p{M}\p{N}._·-]+$/u
  if(!pattern.test(value)||value.length>network.limit||value==='.'||value==='..')return null
  const handle=encodeURIComponent(value)
  const href=network.id==='discord'?'':network.id==='instagram'?'https://www.instagram.com/'+handle+'/':'https://'+network.prefix+handle
  return {value,href,label:network.name+' · @'+value}
}

export function hasSocialLinks(details:Links){
  return networks.some(network=>parseLink(network,details[network.id]))
}

export function normalizeLinks(details:Links){
  const result:Links={}
  for(const network of networks){
    const value=details[network.id]
    const link=parseLink(network,value)
    if(value?.trim()&&!link)return null
    if(value!==undefined)result[network.id]=link?.value??''
  }
  return result
}

export function SocialFields({details,fr,update}:{details:Links;fr:boolean;update:(key:LinkId,value:string)=>void}){
  const ui=useCopy()
  return <fieldset className="pe-socials">
    <legend>{ui('Enter a handle or paste a profile link.','Ajoute un pseudo ou un lien de profil.')}</legend>
    {networks.map(network=>{
      const {id}=network
      const name=id==='website'?ui('Website','Site web'):network.name
      const value=details[id]??''
      const link=parseLink(network,value)
      const invalid=!!value.trim()&&!link
      const example=id==='website'?'https://example.com':network.prefix+(ui('username','pseudo'))
      return <div key={id} className="pe-social-row">
        <div className="pe-social-field" data-invalid={invalid}>
          <label htmlFor={'pe-'+id}><SocialIcon id={id}/>{name}</label>
          <input id={'pe-'+id} value={value} placeholder={example} autoCapitalize="none" spellCheck={false}
            aria-invalid={invalid} aria-describedby={invalid?'error-'+id:undefined}
            onChange={e=>update(id,e.target.value)}/>
          {link?.href&&<a href={link.href} aria-label={ui('Open {name}').replace('{name}',name)} title={link.href} target="_blank" rel="noopener noreferrer">↗</a>}
          {value&&<button type="button" aria-label={ui('Remove {name}').replace('{name}',name)} onClick={()=>update(id,'')}><VideoIcon name="close"/></button>}
        </div>
        {invalid&&<small id={'error-'+id}>{ui('Try','Format attendu')} · {example}</small>}
      </div>
    })}
  </fieldset>
}

export function SocialLinks({details,fr,preview,edit}:{details:Links;fr:boolean;preview:boolean;edit:()=>void}){
  const ui=useCopy()
  const [copy,setCopy]=useState('')
  const filled=hasSocialLinks(details)
  if(preview&&!filled)return null
  return <div className="cp-socials">
    {filled&&<div className="cp-links">{networks.map(network=>{
      const link=parseLink(network,details[network.id])
      if(!link)return null
      const content=<><SocialIcon id={network.id}/><span>{link.label}</span></>
      return link.href?<a key={network.id} href={link.href} title={link.href} target="_blank" rel="noopener noreferrer">{content}<b aria-hidden="true">↗</b></a>:
        <button key={network.id} title={ui('Copy Discord username','Copier le pseudo Discord')} onClick={async()=>{
          try{await navigator.clipboard.writeText(link.value);setCopy(ui('Username copied','Pseudo copié'))}
          catch{setCopy(ui('Could not copy','Copie impossible'))}
          setTimeout(()=>setCopy(''),2000)
        }}>{content}<VideoIcon name="copy"/></button>
    })}</div>}
    {copy&&<small role="status">{copy}</small>}
    {!preview&&<button className="cp-add-links" onClick={edit}>
      {filled?<VideoIcon name="prompt"/>:<span aria-hidden="true">{socials.slice(0,3).map(n=><i key={n.id}><SocialIcon id={n.id}/></i>)}</span>}
      {filled?(ui('Edit social links','Modifier les liens')):(ui('Add social links','Ajouter des liens'))}
      <VideoIcon name={filled?'arrow':'plus'}/>
    </button>}
  </div>
}
