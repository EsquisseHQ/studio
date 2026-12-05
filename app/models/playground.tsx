'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { RateValues, rateUnit } from './model-rates'
import { VideoIcon } from '../video/video-media'
import { AttachmentPicker, ChatDialog, modelById, modelOptions, type ChatAsset } from './playground-dialogs'
import './playground.css'
import { Battle, BattleIcon } from './battle'
import { PlaygroundLibrary } from './playground-library'
import { AgentModelMenu } from './agent-model-menu'
import { RegieMark } from '../agent/regie-mark'
import { RegieTools } from '../agent/regie-tools'
import { SkillGallery, SkillEditor } from '../agent/skills'
import type { SkillLaunch } from '../agent/skill-showcase'
import { readPersonalSkills, storePersonalSkills, readSkillUsage, recordSkillUse, type Skill } from '../agent/skill-library'
import { RegieSidebar } from '../agent/regie-sidebar'
import { Memory } from '../agent/memory'
import { Connectors } from '../agent/connectors'
import { Projects, ProjectEditor, readProjects, saveProject } from '../agent/projects'
import { VoiceInput } from '../agent/voice-input'
import { EffortPicker, defaultEffort, type Effort } from '../agent/effort-picker'
import { ApprovalPicker, type Approval } from '../agent/approval-picker'
import { ClassicSettings, type ClassicOptions } from './classic-settings'
import { catalogPair, type BattleState, type Connection } from './battle-provider'
import './battle.css'

type Mode = 'agent' | 'classic' | 'battle'
type Turn = {text:string; models:string[]; assets:ChatAsset[]; options?:ClassicOptions; project?:string; effort?:Effort; approval?:Approval}
type Chat = {id:string; folderId?:string; project?:string; effort?:Effort; approval?:Approval; mode:Mode; primary:string; second:string; turns:Turn[]; draft:string; assets:ChatAsset[]; battle:BattleState; options:ClassicOptions}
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

function SendButton({primary, second, disabled, voice}:{primary:string; second:string; disabled:boolean; voice?:React.ReactNode}) {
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
    {voice}
    <button className="pg-send" type="submit" disabled={disabled} title="Send" aria-label="Send" aria-describedby="pg-send-rates">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6"/></svg>
    </button>
  </>
}
const modeNames = {agent:'Agent chat',classic:'Classic chat',battle:'Battle'}
const titleOf = (c:Chat) => c.battle.rounds[0]?.prompt || c.turns[0]?.text || c.draft
const suggestions = ['Help me shape a creative brief.', 'Suggest three directions for a short film.', 'Help me plan a photo shoot.']

export function Playground({initialModel, initialCompare, initialMode, regie=false, view, myCollection=false}: {initialModel?:string; initialCompare?:string; initialMode:Mode; regie?:boolean; view?:'projects'|'skills'|'connectors'|'memory'; myCollection?:boolean}) {
  const router = useRouter()
  const projectsView=view==='projects'
  const [personal,setPersonal]=useState<Skill[]>([])
  const [creatingSkill,setCreatingSkill]=useState(false)
  const [skillUsage,setSkillUsage]=useState<Record<string,number[]>>({})
  const Mark = regie ? RegieMark : PlaygroundMark
  const brand = regie ? 'Régie' : 'Playground'
  const [projects,setProjects] = useState<string[]>([])
  const [creatingProject,setCreatingProject] = useState(false)
  useEffect(()=>{
    if(!regie) return
    const refresh=()=>{setProjects(readProjects());setPersonal(readPersonalSkills());setSkillUsage(readSkillUsage())}
    refresh()
    window.addEventListener('storage',refresh)
    return ()=>window.removeEventListener('storage',refresh)
  },[regie])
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
  const [memoryExpanded,setMemoryExpanded] = useState(false)
  const compact = mobile ? !drawer : view==='memory' ? !memoryExpanded : collapsed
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
    if (view==='memory') {setMemoryExpanded(!memoryExpanded);return}
    setCollapsed(!collapsed)
    try { localStorage.setItem('esquisse.playground.compact',String(!collapsed)) } catch {}
  }
  const [connection,setConnection] = useState<Connection|null>(null)
  const prompt = useRef<HTMLTextAreaElement>(null)
  const thread = useRef<HTMLDivElement>(null)
  const chat=chats.find(c=>c.id===active)!
  const effort=chat.effort ?? defaultEffort
  const approval=chat.approval ?? 'Ask first'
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
  function showChat() {
    if(view) router.push('/agent',{scroll:false})
    setDrawer(false)
  }
  function insertSkill(skill:Skill, options:SkillLaunch={}) {
    const guide=skill.guide?.map(([heading,text])=>heading+'\n'+text) ?? []
    const text=[skill.instruction,...guide].join('\n\n')
    const file=options.file
    const attachments=file?[{id:crypto.randomUUID(),file,name:file.name}]:[]
    if(file) setUploads(previous=>[...previous,...attachments])
    if(options.send) {
      update({turns:[...chat.turns,makeTurn(text,attachments)]})
    } else {
      update({draft:[chat.draft.trimEnd(),text].filter(Boolean).join('\n\n'),assets:[...chat.assets,...attachments]})
    }
    setSkillUsage(recordSkillUse(skill.id,skillUsage))
    showChat()
    requestAnimationFrame(()=>prompt.current?.focus())
  }
  function openProject(project:string) {
    const previous=chats.find(c=>c.project===project)
    if(previous) setActive(previous.id)
    else start('agent',project)
    showChat()
  }
  function start(mode:Mode, project?:string) {
    const next=newChat(crypto.randomUUID(),mode,chat.primary,chat.second)
    next.project=project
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
  function makeTurn(text:string,assets:ChatAsset[]):Turn {
    return {text,models:[chat.primary,chat.second].filter(Boolean),assets,options:agent?undefined:chat.options,project:chat.project,effort:agent?effort:undefined,approval:agent?approval:undefined}
  }
  function send() {
    const text=chat.draft.trim()
    if (!text) return
    const turn=makeTurn(text,chat.assets)
    update({draft:'',assets:[],turns:[...chat.turns,turn]})
    prompt.current?.focus()
  }
  function historyItems(query='') {
    return chats.filter(c=>titleOf(c).trim() && titleOf(c).toLowerCase().includes(query.trim().toLowerCase()))
      .map(c=><button key={c.id} aria-current={c.id===active ? 'page' : undefined} onClick={()=>{setActive(c.id);setPanel(null);showChat()}}>
        {c.mode==='battle'?<BattleIcon/>:<VideoIcon name={c.mode==='agent'?'frames':'book'}/>}<span>{titleOf(c)}</span></button>)
  }
  const toggleLabel=compact?'Expand sidebar':'Collapse sidebar'
  function searchChats() {
    setDrawer(false)
    setHistoryQuery('')
    setPanel('history')
  }
  return <main className="pg" data-collapsed={compact} data-drawer={drawer}>
    {mobile && drawer && <button className="pg-scrim" aria-label="Dismiss sidebar" tabIndex={-1} onClick={()=>setDrawer(false)}/>}
    <aside className={regie?'pg-rail regie-rail':'pg-rail'} aria-label={brand+' navigation'} onKeyDown={e=>{if(e.key==='Escape' && drawer){setDrawer(false);e.currentTarget.querySelector<HTMLButtonElement>('.pg-sidebar-toggle')?.focus()}}}>
      <div className="pg-brand">
        <strong>{brand}</strong>
        {regie && <button className="regie-search" title="Search chats" aria-label="Search chats" onClick={searchChats}><VideoIcon name="search"/></button>}
        <button className="pg-sidebar-toggle" title={compact ? undefined : toggleLabel} aria-label={toggleLabel} aria-expanded={!compact} aria-controls="pg-library" onClick={toggleSidebar}>
          {compact && !regie && <PlaygroundMark/>}
          <VideoIcon name="detail"/>
          {compact && <span className="pg-toggle-hint" aria-hidden="true">{toggleLabel}</span>}
        </button>
      </div>
      {regie ? <RegieSidebar compact={compact} projects={projects} active={active} view={view}
        openView={next=>{setDrawer(false);router.push('/agent?view='+next,{scroll:false})}}
        createProject={()=>{setDrawer(false);setCreatingProject(true)}}
        chats={chats.map(c=>({id:c.id,title:titleOf(c),project:c.project})).filter(c=>c.title.trim())}
        openChat={id=>{setActive(id);showChat()}}
        newChat={project=>{start('agent',project);showChat()}}/> : <>
      <button title="Search chats" aria-label="Search chats" onClick={searchChats}><VideoIcon name="search"/><span>Search chats</span></button>
      {(['agent','classic','battle'] as const).map(mode=><button key={mode} title={modeNames[mode]} aria-label={modeNames[mode]} aria-pressed={chat.mode===mode} onClick={()=>{switchMode(mode);setDrawer(false)}}>
        {mode==='battle'?<BattleIcon/>:<VideoIcon name={mode==='agent'?'agent':'chatBubble'}/>}<span>{modeNames[mode]}</span></button>)}
      <div id="pg-library" hidden={compact}><PlaygroundLibrary
        onNew={()=>{start(chat.mode);setDrawer(false)}}
        discussions={chats.filter(c=>titleOf(c).trim()).map(c=>({id:c.id,title:titleOf(c),folderId:c.folderId}))} active={active}
        open={id=>{setActive(id);setDrawer(false)}}
        move={(id,folderId)=>setChats(items=>items.map(c=>c.id===id?{...c,folderId}:c))}/></div>
      <a className="pg-catalog-link" href="/models" aria-label="Model catalog" title="Model catalog"><VideoIcon name="grid"/><span>Model catalog</span></a>
      </>}
    </aside>
    <section className="pg-canvas" inert={mobile && drawer} data-mode={chat.mode} data-empty={!hasTurns} data-directory={Boolean(view)} aria-label={view==='memory'?'Memory':projectsView?'Projects':view==='skills'?'Skills':view==='connectors'?'Connectors':modeNames[chat.mode]}>
      {view==='memory' && <Memory useInChat={text=>{
        update({draft:[chat.draft.trimEnd(),text].filter(Boolean).join('\n\n')})
        showChat()
        requestAnimationFrame(()=>prompt.current?.focus())
      }}/>}
      {view==='connectors' && <Connectors mine={myCollection} changeTab={mine=>router.push('/agent?view=connectors'+(mine?'&tab=my':''),{scroll:false})}/>}
      {view==='skills' && <SkillGallery key={personal.length} personal={personal} mine={myCollection} usage={skillUsage}
        changeTab={mine=>router.push('/agent?view=skills'+(mine?'&tab=my':''),{scroll:false})}
        create={()=>setCreatingSkill(true)} useSkill={insertSkill}/>}
      {projectsView && <Projects projects={projects} create={()=>setCreatingProject(true)} open={openProject}/>}
      {!regie && <header className="pg-bar">
        <button className="pg-switch" onClick={()=>switchMode(otherMode)}><VideoIcon name={agent?'book':'frames'}/>Use {modeNames[otherMode].toLowerCase()}</button>
      </header>}
      {battle ? <Battle key={active} state={chat.battle} draft={chat.draft} setDraft={draft=>update({draft})}
        update={change=>setChats(items=>items.map(c=>c.id===active?{...c,battle:change(c.battle)}:c))}
        connection={connection} setConnection={setConnection}/> : <>{hasTurns && <div ref={thread} className="pg-thread" role="region" aria-label="Conversation">
        {chat.turns.map((t,i)=><article key={i}>
          <div className="pg-user"><small>You</small><p>{t.text}</p>{t.assets.map(a=><span className="pg-file" key={a.id}>{a.name}</span>)}</div>
          <div className="pg-previews" role="region" aria-label="Request preview">
            {t.models.map(id=><details key={id}><summary><span className="pg-dot"/><strong>{modelById(id).name}</strong><small>Request preview</small></summary>
              <p>{t.text}</p>
              {t.project && <p>Project · {t.project}</p>}
              {t.effort && <p>Reasoning effort · {t.effort}</p>}
              {t.approval && <p>Action approval · {t.approval}</p>}
              {t.options && <p>Web search {t.options.web?'on':'off'} · URL extraction {t.options.extractUrls?'on':'off'}</p>}
              {i>0 && <p>Earlier messages included · {i}</p>}
              {t.assets.length>0 && <p>Attachments · {t.assets.map(a=>a.name).join(', ')}</p>}
            </details>)}
          </div>
        </article>)}
      </div>}
      <div className="pg-center"><div className="pg-compose-wrap">
        {!hasTurns && <div className="pg-welcome"><Mark/><h1>{regie ? 'What are we working on?' : agent ? 'What would you like to explore?' : 'Start a conversation'}</h1></div>}
        <form className="pg-composer" onSubmit={e=>{e.preventDefault();send()}}>
          {chat.assets.length>0 && <div className="pg-attached">{chat.assets.map(a=><button key={a.id} type="button" aria-label={'Remove '+a.name} onClick={()=>update({assets:chat.assets.filter(item=>item.id!==a.id)})}>{a.name}<VideoIcon name="close"/></button>)}</div>}
          <textarea ref={prompt} aria-label="Prompt" rows={2} placeholder={agent?'Describe what you’d like to explore…':'Write a message…'} value={chat.draft} onChange={e=>update({draft:e.target.value})}
            onKeyDown={e=>{if(e.key==='Enter' && !e.shiftKey && !e.nativeEvent.isComposing){e.preventDefault();send()}}}/>
          <div className={agent?'pg-controls regie-controls':'pg-controls'}>
            <div className={agent?'regie-pickers':'pg-pickers'}>
            <button type="button" title="Add to chat" aria-label="Add to chat" onClick={()=>setPanel('attachments')}><VideoIcon name={agent?'paperclip':'plus'}/></button>
            {!agent && <ClassicSettings options={chat.options} change={options=>update({options})}/>}
            <AgentModelMenu agent={agent} selected={chat.primary} comparing={Boolean(chat.second)} choose={id=>update({primary:id,second:id===chat.second?'':chat.second})}/>
            {agent && <div className="regie-policies">
              <EffortPicker model={modelById(chat.primary).name} value={effort} change={level=>update({effort:level})}/>
              <ApprovalPicker value={approval} change={mode=>update({approval:mode})}/>
            </div>}
            </div>
            <SendButton primary={chat.primary} second={chat.second} disabled={!chat.draft.trim()}
              voice={agent && !view && <VoiceInput key={active+':'+chat.turns.length} append={text=>{
                setChats(items=>items.map(c=>c.id===active && c.turns.length===chat.turns.length
                  ? {...c,draft:c.draft+(c.draft && !/\s$/.test(c.draft)?' ':'')+text} : c))
              }}/>}/>
          </div>
        </form>
        {regie && <RegieTools project={chat.project || ''} projects={projects}
          createProject={()=>setCreatingProject(true)} chooseProject={project=>update({project})}
          personal={personal} createSkill={()=>setCreatingSkill(true)} insertSkill={insertSkill}/>}
        {!regie && !hasTurns && agent && <div className="pg-suggestions">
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
    {creatingSkill && <SkillEditor personal={personal} close={()=>setCreatingSkill(false)} save={skill=>{
      const saved=[...new Map([...personal,...readPersonalSkills(),skill].map(item=>[item.id,item])).values()]
      setPersonal(saved);storePersonalSkills(saved);setCreatingSkill(false)
      if(view==='skills') router.push('/agent?view=skills&tab=my',{scroll:false})
    }}/>}
    {creatingProject && <ProjectEditor projects={projects} close={()=>setCreatingProject(false)} create={name=>{
      setProjects(saveProject(name,projects))
      setCreatingProject(false)
      if(projectsView) openProject(name)
      else update({project:name})
    }}/>}
    {panel==='history' && <ChatDialog title="Conversations" close={()=>setPanel(null)}>
      <input className="pg-search" autoFocus aria-label="Search conversations" placeholder="Search conversations…" value={historyQuery} onChange={e=>setHistoryQuery(e.target.value)}/>
      <div className="pg-history pg-history-results">{historyItems(historyQuery).length ? historyItems(historyQuery) : <p>No conversations found.</p>}</div>
    </ChatDialog>}
    {panel==='attachments' && <AttachmentPicker current={chat.assets} uploads={uploads} addUploads={items=>setUploads(u=>[...u,...items])}
      apply={assets=>{update({assets});setPanel(null)}} close={()=>setPanel(null)}/>}
  </main>
}
