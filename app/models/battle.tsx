
'use client'
import { useCopy } from '../i18n'

import { useEffect, useId, useRef, useState } from 'react'
import { ModelPriceHint } from './model-rates'
import { useStudioProvider } from '../studio-provider'
import { catalogModels } from '../../lib/language-models'
import { ChatDialog } from './playground-dialogs'
import { VideoIcon } from '../video/video-media'
import { agentChallenges, attachmentLimitMB, BattleMenus, BattleShortcuts, BattleEffort, resolveTask, type BattleTask } from './battle-toolbar'
import { battleLevels, connectBattle, getBattleReply, liveMatch, type BattleState, type Connection, type Contender, type Reply, type Round } from './battle-provider'

import { BattleIcon } from './battle-icon'
export { BattleIcon }

function Mark({model,side}:{model:Contender;side:number}) {
  return <span aria-hidden="true" className={'bt-mark side-'+side}>{model.icon ? <img src={'/model-creators/'+model.icon} alt=""/> : side?'B':'A'}</span>
}

const votes = ['A is better','Both good','Both poor','B is better']
type Props = {
  state: BattleState; update:(change:(b:BattleState)=>BattleState)=>void
  draft:string; setDraft:(s:string)=>void; connection:Connection|null; setConnection:(c:Connection|null)=>void
}

export function Battle({state,update,draft,setDraft,connection,setConnection}:Props) {
  const ui=useCopy()
  const {pair,rounds}=state
  const provider=useStudioProvider('battle',1,{primary:pair[0].catalogId??pair[0].id,second:pair[1].catalogId??pair[1].id})
  const [picker,setPicker]=useState<number|null>(null)
  const chooser=useRef<HTMLDivElement>(null)
  const modelButton=useRef<HTMLButtonElement>(null)
  const chooserId=useId()
  const levels=battleLevels(pair)
  const effort=state.effort&&levels.includes(state.effort)?state.effort:undefined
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
  useEffect(()=>{
    if(picker===null)return
    const menu=chooser.current!
    const button=modelButton.current!
    menu.showPopover()
    const position=()=>{
      const rect=button.getBoundingClientRect()
      const above=rect.top>innerHeight-rect.bottom
      const roomForPrices=innerWidth>=820?178:8
      menu.style.left=Math.max(8,Math.min(rect.left,innerWidth-menu.offsetWidth-roomForPrices))+'px'
      menu.style.top=above?'auto':rect.bottom+6+'px'
      menu.style.bottom=above?innerHeight-rect.top+6+'px':'auto'
      menu.style.maxHeight=Math.max(130,(above?rect.top:innerHeight-rect.bottom)-14)+'px'
    }
    position()
    menu.querySelector('input')?.focus({preventScroll:true})
    menu.querySelector('.pg-quick-list')?.scrollTo(0,0)
    window.addEventListener('resize',position)
    return ()=>window.removeEventListener('resize',position)
  },[picker])
  useEffect(()=>{ if(feed.current) feed.current.scrollTop=feed.current.scrollHeight },[rounds.length])
  function choose(model:Contender) {
    if(picker===null) return
    const slot=picker
    update(b=>{
      const pair=b.pair.map((m,i)=>i===slot?model:m)
      return {...b,pair,effort:effort&&battleLevels(pair).includes(effort)?effort:undefined}
    })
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
      update(b=>({...b,pair:mapped,effort:effort&&battleLevels(mapped).includes(effort)?effort:undefined}))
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
    if(provider.preview)return
    const prompt=draft.trim()
    if(pending || busy.current || reading) return
    if(!prompt) return
    if(!connection) { setAuthError('');setKeyDialog(true);return }
    const missing=pair.findIndex(m=>!connection.models.some(o=>o.id===m.id))
    if(missing>=0) {setNotice('Select an available live model.');showPicker(missing);return}
    const round:Round={id:crypto.randomUUID(),prompt,pair:[...pair],files,mode,effort,task:effectiveTask,replies:pair.map(()=>({text:'',pending:true}))}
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
  const matches=options.filter(m=>picker!==null && m.id!==pair[1-picker].id && (m.name+' '+m.id+' '+(m.provider??'')).toLowerCase().includes(search.trim().toLowerCase()))
  return <>
    {last && <div ref={feed} className="pg-thread bt-feed" role="region" aria-label={ui("Battle rounds")}>
      {rounds.map((round,i)=><article key={round.id}>
        <div className="bt-round-label">{ui("Round")} {i+1}</div>
        <div className="pg-user"><p>{round.prompt}</p>{round.files?.map((f,i)=><span className="pg-file" key={i}>{f.name}</span>)}</div>
        <div className="bt-answers">{round.pair.map((m,side)=><section key={m.id} className={'bt-answer side-'+side}>
          <header><Mark model={m} side={side}/><strong>{m.name}</strong><small>{side?'B':'A'}</small></header>
          <p aria-live="polite">{round.replies[side].pending?ui("Waiting for reply…"):round.replies[side].error || round.replies[side].text}</p>
        </section>)}</div>
        <div className="bt-votes" role="group" aria-label={'Vote on round '+(i+1)}>{votes.map(v=><button key={v} disabled={!round.replies.every(r=>r.text)} aria-pressed={round.vote===v} onClick={()=>vote(round.id,v)}>{v}</button>)}</div>
      </article>)}
    </div>}
    <div className="pg-center bt-center"><div className="pg-compose-wrap">
      {!last && <div className="pg-welcome"><BattleIcon/><h1>{ui("Which model wins this round?")}</h1></div>}
      <form className="pg-composer" onSubmit={e=>{e.preventDefault();void send()}}>
        {files.length>0 && <div className="pg-attached">{files.map((f,i)=><button type="button" key={i} aria-label={'Remove '+f.name} onClick={()=>update(b=>({...b,files:b.files?.filter((_,j)=>i!==j)}))}>{f.name}<VideoIcon name="close"/></button>)}</div>}
        <div className="pg-provider-line"><textarea ref={input} aria-label={ui("Battle prompt")} placeholder={task==='Code'?ui("Describe the website or app…"):task==='Web Search'?ui("What would you like to look up?"):last?ui("Ask a follow-up…"):ui("Type @ to pick your models, then give them a prompt…")} rows={2} value={draft}
          onChange={e=>edit(e.target.value,e.target.selectionStart)}
          onKeyDown={e=>{if(e.key==='Enter' && !e.shiftKey && !e.nativeEvent.isComposing){e.preventDefault();void send()}}}/>
          {provider.picker({busy:pending||reading,price:connection?'Connected':'Key required'})}
        </div>
        <div className="pg-controls bt-controls">
          <input ref={upload} type="file" hidden multiple accept=".txt,.md,.csv,.json" onChange={e=>{const selection=Array.from(e.target.files??[]);e.target.value='';if(selection.length) void attach(selection)}}/>
          <BattleMenus task={task} onTask={selectTask} mode={mode} onMode={mode=>update(b=>({...b,mode}))} onUpload={()=>upload.current?.click()} disabled={pending || reading}/>
          <button type="button" ref={modelButton} className="bt-model" disabled={pending} onClick={()=>picker===null?showPicker(0):chooser.current?.hidePopover()} aria-label={ui("Model")} aria-expanded={picker!==null} aria-controls={chooserId} aria-haspopup="dialog" title={pair.map(m=>m.name).join(' / ')}>
            <span className="bt-pair-icons">{pair.map((m,i)=><Mark key={i} model={m} side={i}/>)}</span>{ui("Model")}<i className="bt-caret"/></button>
          <BattleEffort levels={levels} value={effort} change={effort=>update(b=>({...b,effort}))} disabled={pending}/>
          {!provider.preview && <button type="submit" className="pg-send" aria-label={ui("Send")} title={ui("Send")} disabled={!draft.trim() || pending || reading}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6"/></svg>
          </button>}
        </div>
        {provider.preview&&provider.simulate('chat-simulation')}
      </form>
      {notice && <p className="bt-notice" role="status">{notice}</p>}
      {!last && <BattleShortcuts onTask={selectTask} onChallenge={selectChallenge}/>}
    </div></div>
    {picker!==null && <div ref={chooser} id={chooserId} role="dialog" aria-label={'Choose model '+(picker?'B':'A')} className="pg-agent-menu bt-chooser" popover="auto"
      onToggle={event=>{if(event.newState==='closed'){setPicker(null);mention.current=null}}}>
      <div className="bt-slots">{pair.map((m,i)=><button key={i} aria-pressed={picker===i} onClick={()=>{setSearch('');setPicker(i)}}><Mark model={m} side={i}/><span><small>{ui("Model")} {i?'B':'A'}</small><strong>{m.name}</strong></span></button>)}</div>
      <div className="pg-model-search"><VideoIcon name="search"/><input className="pg-search" aria-label={ui("Search battle models")} placeholder={ui("Search models…")} value={search} onChange={e=>setSearch(e.target.value)}
        onKeyDown={e=>{if(e.key==='Enter' && matches.length){e.preventDefault();choose(matches[0])}}}/>
      </div>
      <div className="pg-quick-list" key={picker+':'+search}>{matches.map(m=><div key={m.id} className="pg-priced-model">
        <button aria-pressed={pair[picker].id===m.id} onClick={()=>choose(m)}>
          <span className="pg-selection-mark">{pair[picker].id===m.id&&<VideoIcon name="check"/>}</span>
          <Mark model={m} side={picker}/><span><strong>{m.name}</strong><small>{m.provider||m.id}</small></span>
        </button>
        <ModelPriceHint model={m}/>
      </div>)}
        {!matches.length && <p>{ui("No matching models.")}</p>}</div>
      <a className="pg-catalog-link" href="/models" target="_blank" rel="noopener">{ui("View model catalog")}</a>
    </div>}
    {keyDialog && <ChatDialog title={ui("Connect OpenRouter")} close={()=>{if(!connecting){setKeyDialog(false);setKeyInput('')}}}>
      <form className="bt-connect" onSubmit={e=>{e.preventDefault();void connect()}}>
        <p>{ui("Each prompt goes to both models using your OpenRouter credits. Your key stays in this tab.")}</p>
        <label>OpenRouter API key<input autoFocus className="pg-search" type="password" autoComplete="off" value={keyInput} onChange={e=>setKeyInput(e.target.value)}/></label>
        {authError && <p role="alert">{authError}</p>}
        <footer>{connection && <button type="button" disabled={connecting || pending} onClick={()=>{setConnection(null);setKeyInput('');setKeyDialog(false)}}>{ui("Disconnect")}</button>}
          <button className="pg-solid" disabled={!keyInput.trim() || connecting || pending}>{connecting?ui("Connecting…"):ui("Connect")}</button></footer>
      </form>
    </ChatDialog>}
  </>
}
