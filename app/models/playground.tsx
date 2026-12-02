'use client'

import { useEffect, useRef, useState } from 'react'
import { RateValues, rateUnit } from './model-rates'
import { VideoIcon } from '../video/video-media'
import { AttachmentPicker, ChatDialog, modelById, modelOptions, type ChatAsset } from './playground-dialogs'
import './playground.css'
import { Battle, BattleIcon } from './battle'
import { PlaygroundLibrary } from './playground-library'
import { AgentModelMenu } from './agent-model-menu'
import { ClassicSettings, type ClassicOptions } from './classic-settings'
import { catalogPair, type BattleState, type Connection } from './battle-provider'
import './battle.css'

type Mode = 'agent' | 'classic' | 'battle'
type Turn = {text:string; models:string[]; assets:ChatAsset[]; options?:ClassicOptions}
type Chat = {id:string; folderId?:string; mode:Mode; primary:string; second:string; turns:Turn[]; draft:string; assets:ChatAsset[]; battle:BattleState; options:ClassicOptions}
type Panel = 'attachments' | 'history' | null

function newChat(id:string, mode:Mode, primary='auto', second=''):Chat {
  return {id,mode,primary,second,turns:[],draft:'',assets:[],battle:{pair:catalogPair,rounds:[]},options:{web:true,extractUrls:false}}
}

function PlaygroundMark() {
  return <svg className="pg-joystick" width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <path d="M7.5 17.5h17l4 5v3a2 2 0 0 1-2 2h-21a2 2 0 0 1-2-2v-3l4-5Z" fill="#33283d" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/>
    <path d="M4.5 22.5h23M13 18.5l-2-8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
    <circle cx="10.5" cy="7.5" r="3.5" fill="#d9b8ee" stroke="currentColor" strokeWidth="1.5"/>
    <path d="M20 20h2.5" stroke="#d9b8ee" strokeWidth="2" strokeLinecap="round"/>
  </svg>
}

function SendButton({primary, second, disabled}:{primary:string; second:string; disabled:boolean}) {
  const models = [primary, second].filter(Boolean).map(id => ({
    id, name:modelById(id).name
  }))
  return <>
    <span className="pg-send-rates" id="pg-send-rates">
      <small>{rateUnit}</small>
      {models.map(model=><span className="pg-rate-row" key={model.id}>
        {models.length>1 && <b className="pg-rate-model">{model.name}</b>}
        <RateValues modelId={model.id}/>
      </span>)}
    </span>
    <button className="pg-send" type="submit" disabled={disabled} title="Send" aria-label="Send" aria-describedby="pg-send-rates">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6"/></svg>
    </button>
  </>
}
const modeNames = {agent:'Agent chat',classic:'Classic chat',battle:'Battle'}
const titleOf = (c:Chat) => c.battle.rounds[0]?.prompt || c.turns[0]?.text || c.draft
const suggestions = ['Help me shape a creative brief.', 'Suggest three directions for a short film.', 'Help me plan a photo shoot.']

export function Playground({initialModel, initialCompare, initialMode}: {initialModel?:string; initialCompare?:string; initialMode:Mode}) {
  const [chats,setChats] = useState<Chat[]>(()=>{
    const primary=modelById(initialModel).id
    const second=modelOptions.find(m=>m.id===initialCompare && m.id!==primary)?.id
    return [newChat('first',initialMode,primary,second)]
  })
  const [active,setActive] = useState('first')
  const [panel,setPanel] = useState<Panel>(null)
  const [historyQuery,setHistoryQuery] = useState('')
  const [uploads,setUploads] = useState<ChatAsset[]>([])
  const [collapsed,setCollapsed] = useState(false)
  const [mobile,setMobile] = useState(false)
  const [drawer,setDrawer] = useState(false)
  const compact = mobile ? !drawer : collapsed
  useEffect(()=>{
    const query=window.matchMedia('(max-width:760px)')
    const resize=()=>{setMobile(query.matches);setDrawer(false)}
    resize()
    try { setCollapsed(localStorage.getItem('esquisse.playground.compact')==='true') } catch {}
    query.addEventListener('change',resize)
    return ()=>query.removeEventListener('change',resize)
  },[])
  function toggleSidebar() {
    if (mobile) {setDrawer(!drawer);return}
    setCollapsed(!collapsed)
    try { localStorage.setItem('esquisse.playground.compact',String(!collapsed)) } catch {}
  }
  const [connection,setConnection] = useState<Connection|null>(null)
  const prompt = useRef<HTMLTextAreaElement>(null)
  const thread = useRef<HTMLDivElement>(null)
  const chat=chats.find(c=>c.id===active)!
  const agent=chat.mode==='agent'
  const otherMode=agent ? 'classic' : 'agent'
  const battle=chat.mode==='battle'
  const hasTurns=chat.turns.length>0 || chat.battle.rounds.length>0
  useEffect(()=>{
    if (thread.current) thread.current.scrollTop=thread.current.scrollHeight
  },[active,chat.turns.length])

  function update(patch:Partial<Chat>) {
    setChats(items=>items.map(c=>c.id===active ? {...c,...patch} : c))
  }
  function start(mode:Mode) {
    const next=newChat(crypto.randomUUID(),mode,chat.primary,chat.second)
    if (mode==='battle') next.battle.mode=chat.mode==='battle' ? chat.battle.mode : chat.mode
    if(mode==='battle' && connection) next.battle.pair=chat.battle.pair
    setChats(items=>[next,...items.filter(c=>titleOf(c) || c.assets.length)])
    setActive(next.id); setPanel(null); prompt.current?.focus()
  }
  function switchMode(mode:Mode) {
    if (chat.mode===mode) return
    if (hasTurns || chat.assets.length && mode==='battle') start(mode)
    else if (mode==='battle') update({mode,battle:{...chat.battle,mode:chat.mode==='agent'?'agent':'classic'}})
    else update({mode})
  }
  function send() {
    const text=chat.draft.trim()
    if (!text) return
    const turn={text,models:[chat.primary,chat.second].filter(Boolean),assets:chat.assets,options:agent?undefined:chat.options}
    update({draft:'',assets:[],turns:[...chat.turns,turn]})
    prompt.current?.focus()
  }
  function historyItems(query='') {
    return chats.filter(c=>titleOf(c).trim() && titleOf(c).toLowerCase().includes(query.trim().toLowerCase()))
      .map(c=><button key={c.id} aria-current={c.id===active ? 'page' : undefined} onClick={()=>{setActive(c.id);setPanel(null)}}>
        {c.mode==='battle'?<BattleIcon/>:<VideoIcon name={c.mode==='agent'?'frames':'book'}/>}<span>{titleOf(c)}</span></button>)
  }
  const toggleLabel=compact?'Expand sidebar':'Collapse sidebar'
  return <main className="pg" data-collapsed={compact} data-drawer={drawer}>
    {mobile && drawer && <button className="pg-scrim" aria-label="Dismiss sidebar" tabIndex={-1} onClick={()=>setDrawer(false)}/>}
    <aside className="pg-rail" aria-label="Playground navigation" onKeyDown={e=>{if(e.key==='Escape' && drawer){setDrawer(false);e.currentTarget.querySelector('button')?.focus()}}}>
      <div className="pg-brand">
        <strong>Playground</strong>
        <button className="pg-sidebar-toggle" title={compact ? undefined : toggleLabel} aria-label={toggleLabel} aria-expanded={!compact} aria-controls="pg-library" onClick={toggleSidebar}>
          {compact && <PlaygroundMark/>}
          <VideoIcon name="detail"/>
          {compact && <span className="pg-toggle-hint" aria-hidden="true">{toggleLabel}</span>}
        </button>
      </div>
      <button title="Search chats" aria-label="Search chats" onClick={()=>{setDrawer(false);setHistoryQuery('');setPanel('history')}}><VideoIcon name="search"/><span>Search chats</span></button>
      {(['agent','classic','battle'] as const).map(mode=><button key={mode} title={modeNames[mode]} aria-label={modeNames[mode]} aria-pressed={chat.mode===mode} onClick={()=>{switchMode(mode);setDrawer(false)}}>
        {mode==='battle'?<BattleIcon/>:<VideoIcon name={mode==='agent'?'agent':'chatBubble'}/>}<span>{modeNames[mode]}</span></button>)}
      <div id="pg-library" hidden={compact}><PlaygroundLibrary
        onNew={()=>{start(chat.mode);setDrawer(false)}}
        discussions={chats.filter(c=>titleOf(c).trim()).map(c=>({id:c.id,title:titleOf(c),folderId:c.folderId}))} active={active}
        open={id=>{setActive(id);setDrawer(false)}}
        move={(id,folderId)=>setChats(items=>items.map(c=>c.id===id?{...c,folderId}:c))}/></div>
      <a className="pg-catalog-link" href="/models" aria-label="Model catalog" title="Model catalog"><VideoIcon name="grid"/><span>Model catalog</span></a>
    </aside>
    <section className="pg-canvas" inert={mobile && drawer} data-mode={chat.mode} data-empty={!hasTurns} aria-label={modeNames[chat.mode]}>
      <header className="pg-bar">
        <button className="pg-switch" onClick={()=>switchMode(otherMode)}><VideoIcon name={agent?'book':'frames'}/>Use {modeNames[otherMode].toLowerCase()}</button>
      </header>
      {battle ? <Battle key={active} state={chat.battle} draft={chat.draft} setDraft={draft=>update({draft})}
        update={change=>setChats(items=>items.map(c=>c.id===active?{...c,battle:change(c.battle)}:c))}
        connection={connection} setConnection={setConnection}/> : <>{hasTurns && <div ref={thread} className="pg-thread" role="region" aria-label="Conversation">
        {chat.turns.map((t,i)=><article key={i}>
          <div className="pg-user"><small>You</small><p>{t.text}</p>{t.assets.map(a=><span className="pg-file" key={a.id}>{a.name}</span>)}</div>
          <div className="pg-previews" role="region" aria-label="Request preview">
            {t.models.map(id=><details key={id}><summary><span className="pg-dot"/><strong>{modelById(id).name}</strong><small>Request preview</small></summary>
              <p>{t.text}</p>
              {t.options && <p>Web search {t.options.web?'on':'off'} · URL extraction {t.options.extractUrls?'on':'off'}</p>}
              {i>0 && <p>Earlier messages included · {i}</p>}
              {t.assets.length>0 && <p>Attachments · {t.assets.map(a=>a.name).join(', ')}</p>}
            </details>)}
          </div>
        </article>)}
      </div>}
      <div className="pg-center"><div className="pg-compose-wrap">
        {!hasTurns && <div className="pg-welcome"><PlaygroundMark/><h1>{agent ? 'What would you like to explore?' : 'Start a conversation'}</h1></div>}
        <form className="pg-composer" onSubmit={e=>{e.preventDefault();send()}}>
          {chat.assets.length>0 && <div className="pg-attached">{chat.assets.map(a=><button key={a.id} type="button" aria-label={'Remove '+a.name} onClick={()=>update({assets:chat.assets.filter(item=>item.id!==a.id)})}>{a.name}<VideoIcon name="close"/></button>)}</div>}
          <textarea ref={prompt} aria-label="Prompt" rows={2} placeholder={agent?'Describe what you’d like to explore…':'Write a message…'} value={chat.draft} onChange={e=>update({draft:e.target.value})}
            onKeyDown={e=>{if(e.key==='Enter' && !e.shiftKey && !e.nativeEvent.isComposing){e.preventDefault();send()}}}/>
          <div className="pg-controls">
            <button type="button" title="Add to chat" aria-label="Add to chat" onClick={()=>setPanel('attachments')}><VideoIcon name={agent?'paperclip':'plus'}/></button>
            {!agent && <ClassicSettings options={chat.options} change={options=>update({options})}/>}
            <AgentModelMenu agent={agent} selected={chat.primary} comparing={Boolean(chat.second)} choose={id=>update({primary:id,second:id===chat.second?'':chat.second})}/>
            <SendButton primary={chat.primary} second={chat.second} disabled={!chat.draft.trim()}/>
          </div>
        </form>
        {!hasTurns && agent && <div className="pg-suggestions">
          <button onClick={()=>{update({draft:suggestions[0]});prompt.current?.focus()}}><VideoIcon name="prompt"/>Write a brief</button>
          <a href="/image"><VideoIcon name="photo"/>Create an image</a><a href="/video"><VideoIcon name="camera"/>Make a video</a>
          <button onClick={()=>{update({draft:suggestions[(suggestions.indexOf(chat.draft)+1)%suggestions.length]});prompt.current?.focus()}}><VideoIcon name="frames"/>Inspire me</button>
        </div>}
        {!hasTurns && !agent && <div className="pg-suggestions">
          {([['prompt','Draft a message','Help me draft a message about '],['text','Summarize text','Summarize the following text: '],['chatBubble','Explain an idea','Explain the following idea in simple terms: ']] as const).map(([icon,label,draft])=>
            <button key={label} onClick={()=>{update({draft});prompt.current?.focus()}}><VideoIcon name={icon}/>{label}</button>)}
        </div>}
      </div></div>
      </>}
    </section>
    {panel==='history' && <ChatDialog title="Conversations" close={()=>setPanel(null)}>
      <input className="pg-search" autoFocus aria-label="Search conversations" placeholder="Search conversations…" value={historyQuery} onChange={e=>setHistoryQuery(e.target.value)}/>
      <div className="pg-history pg-history-results">{historyItems(historyQuery).length ? historyItems(historyQuery) : <p>No conversations found.</p>}</div>
    </ChatDialog>}
    {panel==='attachments' && <AttachmentPicker current={chat.assets} uploads={uploads} addUploads={items=>setUploads(u=>[...u,...items])}
      apply={assets=>{update({assets});setPanel(null)}} close={()=>setPanel(null)}/>}
  </main>
}
