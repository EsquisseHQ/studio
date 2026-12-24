import { Label } from '../i18n'
import {useEffect,useState} from 'react'
import {AuthDialog} from '../auth-dialog'
import type {Message} from '../../lib/community-forum'
import {CommunityIcon as Icon} from './icons'

export function Comments({id,signedIn}:{id:string;signedIn:boolean}){
  const [comments,update]=useState<Message[]>([])
  const [text,write]=useState('')
  const [error,warn]=useState('')
  const [busy,wait]=useState(true)
  const [login,show]=useState(false)
  const url='/api/community/comments?shot='+encodeURIComponent(id)
  useEffect(()=>{
    const abort=new AbortController()
    void fetch(url,{signal:abort.signal}).then(async res=>{
      if(!res.ok)throw Error()
      update(await res.json())
    }).catch(()=>{if(!abort.signal.aborted)warn('Could not load comments.')})
      .finally(()=>{if(!abort.signal.aborted)wait(false)})
    return ()=>abort.abort()
  },[url])
  async function send(input:{body:string}|{remove:string}){
    wait(true);warn('')
    try{
      const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)})
      const data=await response.json()
      if(!response.ok){warn(data.error);return}
      update(data)
      if('body' in input)write('')
    }catch{warn('Could not update comments.')}
    finally{wait(false)}
  }
  return <section className="sd-comments">
    {signedIn?<form onSubmit={e=>{e.preventDefault();void send({body:text})}}>
      <textarea aria-label="Comment" value={text} onChange={e=>write(e.target.value)} maxLength={1000} rows={3} placeholder="Add a public comment…"/>
      <button disabled={busy||!text.trim()}><Label text="Post comment"/></button>
    </form>:<button onClick={()=>show(true)}><Label text="Sign in to comment"/></button>}
    {error&&<p role="alert">{error}</p>}
    {!comments.length&&!error&&!busy&&<p><Icon name="comment"/><Label text="No comments yet"/></p>}
    {comments.map(c=><article key={c.id}><strong>{c.mine?'You':c.author}</strong><p>{c.body}</p>
      {c.mine&&<button disabled={busy} onClick={()=>send({remove:c.id})}><Label text="Delete comment"/></button>}</article>)}
    {login&&<AuthDialog close={()=>show(false)}/>}
  </section>
}
