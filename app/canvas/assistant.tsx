import { Label } from '../i18n'
import {useEffect,useRef,useState} from 'react'
import {connectTextModels,requestText,type Connection} from '../models/battle-provider'
import type {Card} from './board'

type Props={node:Card,context:string,change:(fields:Partial<Card>,group?:string)=>void}

export function Assistant({node,context,change}:Props){
  // Credentials live only in this mounted block, outside board data and history.
  const key=useRef<HTMLInputElement>(null)
  const [connection,setConnection]=useState<Connection>()
  const [busy,lock]=useState(false)
  const [error,warn]=useState('')
  const latest=useRef({change,context,node})
  useEffect(()=>{latest.current={change,context,node}})
  const model=connection?.models.find(m=>m.id===node.model)
  const prompt=[node.text.trim(),context].filter(Boolean).join('\n\n')
  async function connect(){
    const token=key.current?.value.trim()
    if(!token||busy)return
    lock(true);warn('')
    try{
      const data=await connectTextModels(token)
      setConnection(data)
    }catch(e){warn(e instanceof Error?e.message:'Could not connect.')}
    finally{lock(false)}
  }
  async function run(){
    if(!connection||!model||!prompt||busy)return
    lock(true);warn('')
    try{
      const reply=await requestText(connection.key,model,[{role:'user',content:prompt}])
      const current=latest.current
      if(reply.error)warn(reply.error)
      else if(context!==current.context||node.text!==current.node.text||node.answer!==current.node.answer||node.model!==current.node.model){
        warn('Input changed. Run again to update the response.')
      }else current.change({answer:reply.text})
    }finally{lock(false)}
  }
  return <div className="cn-tool cn-assistant">
    <header>
      {connection?<><select aria-label="Assistant model" value={model?.id??''} disabled={busy} onChange={e=>change({model:e.target.value})}>
        <option value="" disabled><Label text="Choose a model"/></option>
        {connection.models.map(m=><option key={m.id} value={m.id}>{m.name} · {m.id.split('/')[0]}</option>)}
      </select>
      <button disabled={busy} onClick={()=>{setConnection(undefined);warn('')}}><Label text="Disconnect"/></button></>:<>
        <input ref={key} type="password" autoComplete="off" disabled={busy} aria-label="OpenRouter key" placeholder="OpenRouter key · not saved"/>
        <button disabled={busy} onClick={connect}>{busy?'Connecting…':'Connect'}</button>
      </>}
    </header>
    {context&&<div className="cn-context" title={context}>{context}</div>}
    <textarea aria-label="Assistant instructions" placeholder="What should the assistant do?" disabled={busy} value={node.text}
      onChange={e=>change({text:e.target.value},node.id)}/>
    <footer><span><Label text="Run sends the instructions and linked text to OpenRouter. Charges may apply."/></span>
      <button disabled={busy||!model||!prompt} onClick={run}>{busy&&connection?'Running…':'Run'}</button></footer>
    {error&&<span role="alert">{error}</span>}
    <textarea aria-label="Assistant response" placeholder="Response · edit or paste text to use downstream" value={node.answer??''} disabled={busy}
      onChange={e=>change({answer:e.target.value},node.id+'-answer')}/>
  </div>
}
