import { Label } from '../../i18n'
import { useState } from 'react'
import type { Thread } from '../../../lib/community-forum'
import { samples } from '../../../lib/shot-catalog'
import { CommunityIcon as Icon } from '../icons'

const covers=new Map([['Feedback','portrait'],['Workflows','wave'],['Models','chrome'],['Questions','iris']])
export function cover(topic:string){
  return '/studies/'+(covers.get(topic)??['concrete','wave','iris','coupe','chrome'][topic.charCodeAt(0)%5])+'.webp'
}
export function TopicIcon({topic}:{topic:string}){
  if(!covers.has(topic))return <span aria-hidden="true" className="cf-topic cf-initial" style={{backgroundImage:'linear-gradient(#13082450,#13082488),url('+cover(topic)+')'}}>{topic[0].toUpperCase()}</span>
  return <img className="cf-topic" src={cover(topic)} alt=""/>
}

const paths={
  popular:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM8 16l8-8m-7 0h7v7',
  new:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 2',
  compact:'M3 5h18v5H3zM3 14h18v5H3z',
  card:'M3 4h18v16H3zM3 10h18',
  vote:'M12 2 2 13h6v8h8v-8h6Z',
  bubble:'M22 11.5c0 5-4.5 9-10 9-1.6 0-3.1-.3-4.4-.9L2 21l1.5-5A8.3 8.3 0 0 1 2 11.5c0-5 4.5-9 10-9s10 4 10 9Z'
}
export function FeedIcon({name}:{name:keyof typeof paths}){
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>
}

export function Recent({threads,visit}:{threads:Thread[];visit:(id:string)=>void}){
  return <aside className="cf-recent"><h2><Label text="Recent posts"/></h2>
    {threads.slice(0,5).map(t=>{
      const shot=samples.find(s=>s.id===t.shot)
      return <button key={t.id} onClick={()=>visit(t.id)}>
        <span><TopicIcon topic={t.topic}/>e/{t.topic}</span>
        {shot&&<img className="cf-thumb" src={shot.image} alt=""/>}
        <strong>{t.title}</strong>
        <small>{t.score} {t.score===1?'point':'points'} · {t.replies.length} {t.replies.length===1?'reply':'replies'}</small>
      </button>
    })}
  </aside>
}

export function Attachment({id}:{id:string}){
  const shot=samples.find(s=>s.id===id)
  if(!shot)return null
  return <a className="cf-media" href={'/community#shot='+id} aria-label={'View '+shot.name}>
    <img src={shot.image} alt={shot.name}/>
    <span><Icon name={shot.video?'play':'image'}/>{shot.name}<Icon name="open"/></span>
  </a>
}

export function Share({id}:{id:string}){
  const [status,setStatus]=useState('Share')
  async function copy(){
    try{
      await navigator.clipboard.writeText(location.origin+location.pathname+'#post='+id)
      setStatus('Copied')
    }catch{setStatus('Copy failed')}
    setTimeout(()=>setStatus('Share'),2000)
  }
  return <button aria-label="Share" title="Copy post link" onClick={copy}><Icon name={status==='Copied'?'check':'share'}/><span aria-live="polite">{status}</span></button>
}
