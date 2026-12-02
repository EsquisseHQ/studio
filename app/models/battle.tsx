
'use client'

import { useEffect, useRef, useState } from 'react'
import { catalogModels } from '../../lib/language-models'
import { ChatDialog } from './playground-dialogs'
import { VideoIcon } from '../video/video-media'
import { agentChallenges, attachmentLimitMB, BattleMenus, BattleShortcuts, resolveTask, type BattleTask } from './battle-toolbar'
import { connectBattle, getBattleReply, liveMatch, type BattleState, type Connection, type Contender, type Reply, type Round } from './battle-provider'

export function BattleIcon() {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m3 3 4 1 11 12-2 2L4 7 3 3Zm18 0-4 1-4 5m-4 4-3 3 2 2 3-3m3 4 5-5m-1 4 3 3M5 14l5 5m-4-1-3 3"/></svg>
}

function Mark({model,side}:{model:Contender;side:number}) {
  return <span aria-hidden="true" className={'bt-mark side-'+side}>{model.icon ? <img src={'/model-creators/'+model.icon} alt=""/> : side?'B':'A'}</span>
}

const votes = ['A is better','Both good','Both poor','B is better']
type Props = {
  state: BattleState; update:(change:(b:BattleState)=>BattleState)=>void
  draft:string; setDraft:(s:string)=>void; connection:Connection|null; setConnection:(c:Connection|null)=>void
}

export function Battle({state,update,draft,setDraft,connection,setConnection}:Props) {
  const {pair,rounds}=state
  const [picker,setPicker]=useState<number|null>(null)
  const [search,setSearch]=useState('')
  const [keyDialog,setKeyDialog]=useState(false)
  const [keyInput,setKeyInput]=useState('')
  const [connecting,setConnecting]=useState(false)
  const [notice,setNotice]=useState('')
  const [authError,setAuthError]=useState('')
  const mention = useRef<{start:number;end:number}|null>(null)
  const nextSlot=useRef(0)
  const input=useRef<HTMLTextAreaElement>(null)
  const feed=useRef<HTMLDivElement>(null)
  const upload=useRef<HTMLInputElement>(null)
  const [reading,setReading]=useState(false)
  const task=state.task ?? 'Auto'
  const files=state.files ?? []
  const effectiveTask=resolveTask(task,draft)
  const mode=state.mode ?? 'classic'
  function selectTask(task:BattleTask) {
    update(b=>({...b,task}));setNotice('');input.current?.focus()
  }
  function selectChallenge(prompt:string) {
    const previous = Object.values(agentChallenges).find(text => draft === text || draft.startsWith(text + '\n\n'))
    const context = previous ? draft.slice(previous.length).trimStart() : draft
    setDraft(context.trim() ? prompt + '\n\n' + context : prompt)
    update(b=>({...b,mode:'agent',task:'Text'}))
    setNotice('')
    input.current?.focus()
  }
  async function attach(selection:File[]) {
    if(selection.some(file=>file.size>attachmentLimitMB*1024*1024 || !/\.(txt|md|csv|json)$/i.test(file.name))) {
      setNotice('Choose TXT, Markdown, CSV or JSON files up to '+attachmentLimitMB+' MB each.');return
    }
    setReading(true)
    try {
      const attachments=await Promise.all(selection.map(async file=>({name:file.name,text:await file.text()})))
      update(b=>({...b,files:[...(b.files??[]),...attachments]}));setNotice('')
    } catch {setNotice('This file could not be read.')} finally {setReading(false)}
  }
  const options=connection?.models ?? catalogModels
  const pending=rounds.some(r=>r.replies.some(answer=>answer.pending))
  const busy=useRef(false)
  const last=rounds.at(-1)
  useEffect(()=>{ if(feed.current) feed.current.scrollTop=feed.current.scrollHeight },[rounds.length])
  function choose(model:Contender) {
    if(picker===null) return
    const slot=picker
    update(b=>({...b,pair:b.pair.map((m,i)=>i===slot?model:m)}))
    nextSlot.current=1-slot
    const token=mention.current
    if(token) setDraft(draft.slice(0,token.start)+draft.slice(token.end))
    mention.current=null
    setPicker(null);setNotice('')
    requestAnimationFrame(()=>input.current?.focus())
  }
  function showPicker(slot:number) {
    mention.current=null;setSearch('');setPicker(slot)
  }
  function edit(value:string, cursor:number) {
    setDraft(value)
    const match=value.slice(0,cursor).match(/(?:^|\s)@$/)
    if(match && !pending) {
      mention.current={start:cursor-1,end:cursor}
      setSearch('');setPicker(nextSlot.current)
    }
  }
  async function connect() {
    setConnecting(true);setAuthError('')
    try {
      const connected=await connectBattle(keyInput.trim())
      setConnection(connected);setKeyDialog(false);setKeyInput('')
      const mapped=pair.map(m=>liveMatch(m,connected.models) || m)
      update(b=>({...b,pair:mapped}))
      const missing=mapped.findIndex(m=>!connected.models.some(o=>o.id===m.id))
      if(missing>=0) { showPicker(missing);setNotice('Choose your live models before sending.') }
    } catch(error) {
      setAuthError(error instanceof Error ? error.message : 'Connection failed.')
    } finally {setConnecting(false)}
  }
  function recordAnswer(id:string,side:number,answer:Reply) {
    update(b=>({...b,rounds:b.rounds.map(r=>r.id!==id?r:{...r,replies:r.replies.map((v,i)=>i===side?answer:v)})}))
  }
  async function send() {
    const prompt=draft.trim()
    if(pending || busy.current || reading) return
    if(!prompt) return
    if(!connection) { setAuthError('');setKeyDialog(true);return }
    const missing=pair.findIndex(m=>!connection.models.some(o=>o.id===m.id))
    if(missing>=0) {setNotice('Select an available live model.');showPicker(missing);return}
    const round:Round={id:crypto.randomUUID(),prompt,pair:[...pair],files,mode,task:effectiveTask,replies:pair.map(()=>({text:'',pending:true}))}
    busy.current=true
    update(b=>({...b,files:[],rounds:[...b.rounds,round]}));setDraft('');setNotice('')
    try {
      await Promise.all(pair.map(async (model,side)=>{
        recordAnswer(round.id,side,await getBattleReply(connection.key,model,rounds,round,side))
      }))
    } finally {busy.current=false}
  }
  function vote(id:string,label:string) {
    update(b=>({...b,rounds:b.rounds.map(r=>r.id===id?{...r,vote:label}:r)}))
  }
  const matches=options.filter(m=>picker!==null && m.id!==pair[1-picker].id && (m.name+' '+m.id).toLowerCase().includes(search.trim().toLowerCase()))
  return <>
    {last && <div ref={feed} className="pg-thread bt-feed" role="region" aria-label="Battle rounds">
      {rounds.map((round,i)=><article key={round.id}>
        <div className="bt-round-label">Round {i+1}</div>
        <div className="pg-user"><p>{round.prompt}</p>{round.files?.map((f,i)=><span className="pg-file" key={i}>{f.name}</span>)}</div>
        <div className="bt-answers">{round.pair.map((m,side)=><section key={m.id} className={'bt-answer side-'+side}>
          <header><Mark model={m} side={side}/><strong>{m.name}</strong><small>{side?'B':'A'}</small></header>
          <p aria-live="polite">{round.replies[side].pending?'Waiting for reply…':round.replies[side].error || round.replies[side].text}</p>
        </section>)}</div>
        <div className="bt-votes" role="group" aria-label={'Vote on round '+(i+1)}>{votes.map(v=><button key={v} disabled={!round.replies.every(r=>r.text)} aria-pressed={round.vote===v} onClick={()=>vote(round.id,v)}>{v}</button>)}</div>
      </article>)}
    </div>}
    <div className="pg-center bt-center"><div className="pg-compose-wrap">
      {!last && <div className="pg-welcome"><BattleIcon/><h1>Which model wins this round?</h1></div>}
      <form className="pg-composer" onSubmit={e=>{e.preventDefault();void send()}}>
        {files.length>0 && <div className="pg-attached">{files.map((f,i)=><button type="button" key={i} aria-label={'Remove '+f.name} onClick={()=>update(b=>({...b,files:b.files?.filter((_,j)=>i!==j)}))}>{f.name}<VideoIcon name="close"/></button>)}</div>}
        <textarea ref={input} aria-label="Battle prompt" placeholder={task==='Code'?'Describe the website or app…':task==='Web Search'?'What would you like to look up?':last?'Ask a follow-up…':'Type @ to pick your models, then give them a prompt…'} rows={2} value={draft}
          onChange={e=>edit(e.target.value,e.target.selectionStart)}
          onKeyDown={e=>{if(e.key==='Enter' && !e.shiftKey && !e.nativeEvent.isComposing){e.preventDefault();void send()}}}/>
        <div className="pg-controls bt-controls">
          <input ref={upload} type="file" hidden multiple accept=".txt,.md,.csv,.json" onChange={e=>{const selection=Array.from(e.target.files??[]);e.target.value='';if(selection.length) void attach(selection)}}/>
          <BattleMenus task={task} onTask={selectTask} mode={mode} onMode={mode=>update(b=>({...b,mode}))} onUpload={()=>upload.current?.click()} disabled={pending || reading}/>
          <button type="button" className="bt-model" disabled={pending} onClick={()=>showPicker(0)} aria-label="Model" title={pair.map(m=>m.name).join(' / ')}>
            <span className="bt-pair-icons">{pair.map((m,i)=><Mark key={i} model={m} side={i}/>)}</span>Model<i className="bt-caret"/></button>
          <button type="submit" className="pg-send" aria-label="Send" title="Send" disabled={!draft.trim() || pending || reading}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6"/></svg>
          </button>
        </div>
      </form>
      {notice && <p className="bt-notice" role="status">{notice}</p>}
      {!last && <BattleShortcuts onTask={selectTask} onChallenge={selectChallenge}/>}
    </div></div>
    {picker!==null && <ChatDialog title={'Choose model '+(picker?'B':'A')} close={()=>{setPicker(null);mention.current=null}}>
      <div className="bt-slots">{pair.map((m,i)=><button key={i} aria-pressed={picker===i} onClick={()=>{setSearch('');setPicker(i)}}><Mark model={m} side={i}/><span><small>Model {i?'B':'A'}</small><strong>{m.name}</strong></span></button>)}</div>
      <input className="pg-search" autoFocus aria-label="Search battle models" placeholder="Search models…" value={search} onChange={e=>setSearch(e.target.value)}
        onKeyDown={e=>{if(e.key==='Enter' && matches.length){e.preventDefault();choose(matches[0])}}}/>
      <div className="pg-models">{matches.map(m=><button key={m.id} aria-pressed={pair[picker].id===m.id} onClick={()=>choose(m)}>
        <Mark model={m} side={picker}/><span><strong>{m.name}</strong><small>{'provider' in m ? String(m.provider) : m.id}{'effort' in m && m.effort ? ' · '+m.effort : ''}</small></span>
        {'score' in m && <span className="pg-index" title="AA Intelligence Index">{String(m.score)} pts</span>}</button>)}
        {!matches.length && <p>No matching models.</p>}</div>
      <a className="pg-catalog-link" href="/models" target="_blank" rel="noopener">View model catalog</a>
    </ChatDialog>}
    {keyDialog && <ChatDialog title="Connect OpenRouter" close={()=>{if(!connecting){setKeyDialog(false);setKeyInput('')}}}>
      <form className="bt-connect" onSubmit={e=>{e.preventDefault();void connect()}}>
        <p>Each prompt goes to both models using your OpenRouter credits. Your key stays in this tab.</p>
        <label>OpenRouter API key<input autoFocus className="pg-search" type="password" autoComplete="off" value={keyInput} onChange={e=>setKeyInput(e.target.value)}/></label>
        {authError && <p role="alert">{authError}</p>}
        <footer>{connection && <button type="button" disabled={connecting || pending} onClick={()=>{setConnection(null);setKeyInput('');setKeyDialog(false)}}>Disconnect</button>}
          <button className="pg-solid" disabled={!keyInput.trim() || connecting || pending}>{connecting?'Connecting…':'Connect'}</button></footer>
      </form>
    </ChatDialog>}
  </>
}
