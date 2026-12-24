'use client'
import { useCopy } from '../i18n'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ComposerRates } from './model-rates'
import { GenerationPreview, useStudioProvider } from '../studio-provider'
import type { Decision, Priority } from '../../lib/regie-routing'
import { recordComparison } from '../../lib/routing-history'
import { VideoIcon } from '../video/video-media'
import { AttachmentPicker, modelById, modelOptions, type ChatAsset } from './playground-dialogs'
import './playground.css'
import { Battle, BattleIcon } from './battle'
import { PlaygroundLibrary } from './playground-library'
import { ChatSearch } from './chat-search'
import { ChatActionDialog, type ChatAction, type ChatFlags, type ChatModal } from '../agent/chat-actions'
import { AgentModelMenu } from './agent-model-menu'
import { RegieMark } from '../agent/regie-mark'
import { RegieTools } from '../agent/regie-tools'
import { SkillGallery } from '../agent/skills'
import { SkillCreator, type Creation } from '../agent/skill-creator'
import type { SkillLaunch } from '../agent/skill-showcase'
import { readPersonalSkills, storePersonalSkills, readSkillUsage, recordSkillUse, type Skill } from '../agent/skill-library'
import { PluginGallery } from '../agent/plugins'
import { RegieSidebar, type Directory } from '../agent/regie-sidebar'
import { Memory } from '../agent/memory'
import { Connectors } from '../agent/connectors'
import { Projects, ProjectEditor, readProjects, saveProject, changeProjectName } from '../agent/projects'
import { initialPreferences, readPreferences, storePreferences, RegieSettings, ProjectSettings, type ProjectDialogState, type Preferences } from '../agent/regie-settings'
import { VoiceInput } from '../agent/voice-input'
import { EffortPicker } from '../agent/effort-picker'
import { reasoningFor, type Effort } from '../../lib/reasoning'
import { ApprovalPicker, type Approval } from '../agent/approval-picker'
import { ClassicSettings, type ClassicOptions } from './classic-settings'
import { catalogPair, type BattleState, type Connection } from './battle-provider'
import './battle.css'

type Mode = 'agent' | 'classic' | 'battle'
type Turn = {text:string; models:string[]; assets:ChatAsset[]; options?:ClassicOptions; project?:string; effort?:Effort; approval?:Approval; exampleReply?:string; route?:Decision}
type Chat = ChatFlags & {id:string; title?:string; folderId?:string; project?:string; effort?:Effort; approval?:Approval; mode:Mode; primary:string; second:string; turns:Turn[]; draft:string; assets:ChatAsset[]; battle:BattleState; options:ClassicOptions}
type Panel = 'attachments' | 'history' | 'settings' | null

function newChat(id:string, mode:Mode, primary='auto', second=''):Chat {
  return {id,mode,primary,second,turns:[],draft:'',assets:[],battle:{pair:catalogPair,rounds:[]},options:{web:true,extractUrls:false}}
}

function exampleChats(saved:string[]) {
  const examples = [
    ['Studio Iris','Launch concept','Start with a single drop on a lilac petal. Match the reflection to the curve of the perfume bottle, then pull back to reveal the label.'],
    ['Studio Iris','Product shots','Try three frames. A macro of the glass, a backlit silhouette and a wide shot on warm sandstone with room for copy.'],
    ['Night Drive','Opening sequence','Start at road level. Hold on the empty tunnel until the headlights sweep over the wall, then cut to the rear wheel.'],
    ['Night Drive','Sound design','Layer tire noise, a quiet engine note and the short echo of the tunnel. Drop the music just before the cut.'],
    ['','Voiceover ideas','Try a quiet opening line over the first close-up. “The city wakes slowly. You set the pace.”'],
    ['','Summer lookbook','Pair soft linen with cobalt shadows. Keep the camera still while a breeze moves the fabric.'],
    ['','Storyboard notes','Open wide, cut to the hand on the door, then hold the reaction for a beat before revealing the room.']
  ]
  return examples.flatMap(([project,text,exampleReply],index)=>{
    if(project && saved.some(name=>name.toLowerCase()===project.toLowerCase())) return []
    const item=newChat('sample-'+index,'agent')
    item.project=project || undefined
    item.turns=[{text,exampleReply,assets:[],models:[]}]
    return [item]
  })
}

function PlaygroundMark() {
  return <svg className="pg-joystick" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
    <path d="M7 29h32l5 7v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-4zM5 36h38m-27-7-2-8"/>
    <path d="M29 32.5h5M34 4c.5 5.2 2.5 7 7 7.5-4.5.6-6.5 2.4-7 7.5-.6-5.1-2.6-6.9-7-7.5C31.5 11 33.4 9.2 34 4Z" stroke="var(--lavender)"/>
    <path d="M14 21a8 8 0 1 1 8-8c0 3.9-2.5 6-5.5 6-3.1 0-5.3-2.2-5.3-4.8 0-2.2 1.6-3.6 3.4-3.6 1.7 0 2.5 1.3 2 2.7" stroke="var(--brand-hover)"/>
  </svg>
}

function SendButton({primary, second, disabled, voice, provider}:{
  primary:string; second:string; disabled:boolean; voice?:React.ReactNode; provider:ReturnType<typeof useStudioProvider>
}) {
  const ui=useCopy()
  const {multiple,route,priority,editProviders}=provider
  const models = [primary, second].filter(Boolean).map(id => ({
    id, name:modelById(id).name
  }))
  const rates=<ComposerRates models={models} compact/>
  const action=disabled ? voice : <button className="pg-send" type="submit" title={ui("Send")} aria-label={ui("Send")} aria-describedby={multiple?'pg-route-summary pg-send-rates':'pg-send-rates'}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6"/></svg>
    </button>
  const send=multiple ? <div className="pg-route-action">
    <div id="pg-route-summary">
      {route?.provider ? <GenerationPreview route={route} priority={priority} count={models.length}
        busy={false} edit={editProviders} chatRates={<ComposerRates models={models}/>}/> :
        <button type="button" className="pg-route-price" title={route?.detail} aria-haspopup="dialog"
          onClick={editProviders}>{route?.detail==='Checking providers…'?ui("Checking…"):ui("View routing")}</button>}
    </div>
    {action}
  </div> : action
  if(models.length>1)return <>{send}{rates}</>
  return <div className="pg-send-group">{rates}{send}</div>
}
const modeNames = {agent:'Agent chat',classic:'Classic chat',battle:'Battle'}
const titleOf = (c:Chat) => c.title || c.battle.rounds[0]?.prompt || c.turns[0]?.text || c.draft
function transcript(c:Chat) {
  const messages=c.turns.flatMap(turn=>turn.exampleReply?[turn.text,turn.exampleReply]:[turn.text])
  if(c.draft.trim()) messages.push('Draft\n'+c.draft)
  return messages.join('\n\n')
}
const suggestions = ['Help me shape a creative brief.', 'Suggest three directions for a short film.', 'Help me plan a photo shoot.']

export function Playground({initialModel, initialCompare, initialMode, regie=false, view, myCollection=false, create}: {initialModel?:string; initialCompare?:string; initialMode:Mode; regie?:boolean; view?:Directory; myCollection?:boolean; create?:Creation}) {
  const ui=useCopy()
  const router = useRouter()
  const projectsView=view==='projects'
  const [personal,setPersonal]=useState<Skill[]>([])
  const [skillUsage,setSkillUsage]=useState<Record<string,number[]>>({})
  const Mark = regie ? RegieMark : PlaygroundMark
  const brand = regie ? 'Régie' : 'Playground'
  const [savedProjects,setProjects] = useState<string[]>([])
  const [sampleProjects,setSampleProjects] = useState<string[]>([])
  const [preferences,setPreferences]=useState(initialPreferences)
  const [projectDialog,setProjectDialog]=useState<ProjectDialogState|null>(null)
  const [pinError,setPinError]=useState(false)
  const pinned=preferences.projects.filter(item=>item.pinned).map(item=>item.name)
  const projects=[...new Set([...savedProjects,...sampleProjects])].sort((a,b)=>Number(pinned.includes(b))-Number(pinned.includes(a)))
  const examplesLoaded=useRef(false)
  const [creatingProject,setCreatingProject] = useState<'new'|'current'|null>(null)
  const [chats,setChats] = useState<Chat[]>(()=>{
    const primary=modelById(initialModel).id
    const second=modelOptions.find(m=>m.id===initialCompare && m.id!==primary)?.id
    return [newChat('first',initialMode,primary,second)]
  })
  useEffect(()=>{
    if(!regie) return
    const refresh=()=>{setProjects(readProjects());setPersonal(readPersonalSkills());setSkillUsage(readSkillUsage());setPreferences(readPreferences())}
    refresh()
    const defaults=readPreferences()
    setChats(items=>items.map(item=>item.id==='first' && !item.turns.length
      ? {...item,primary:defaults.model || item.primary,effort:defaults.effort,approval:defaults.approval}:item))
    if(!examplesLoaded.current && ['localhost','127.0.0.1','[::1]'].includes(location.hostname)) {
      examplesLoaded.current=true
      const examples=exampleChats(readProjects())
      setSampleProjects([...new Set(examples.flatMap(c=>c.project?[c.project]:[]))])
      setChats(items=>[...items,...examples])
    }
    window.addEventListener('storage',refresh)
    return ()=>window.removeEventListener('storage',refresh)
  },[regie])
  const [active,setActive] = useState('first')
  // Apply the navigation shortcut once, without remounting chats or changing saved defaults.
  useEffect(()=>{
    if(!regie || !initialModel) return
    setChats(items=>items.map(item=>item.id===active
      ? {...item,primary:initialModel,second:item.second===initialModel?'':item.second} : item))
    router.replace('/agent',{scroll:false})
  },[regie,initialModel,active,router])
  const [chatModal,setChatModal]=useState<ChatModal|null>(null)
  const selectedChat=chatModal && chats.find(item=>item.id===chatModal.id)
  const [copied,setCopied]=useState(false)
  useEffect(()=>{
    if(!copied) return
    const timer=window.setTimeout(()=>setCopied(false),2000)
    return ()=>window.clearTimeout(timer)
  },[copied])
  const [panel,setPanel] = useState<Panel>(null)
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
  // Keep text entered while the server-rendered composer was becoming interactive.
  useEffect(()=>{
    const draft=prompt.current?.value||(regie?new URLSearchParams(location.hash.slice(1)).get('prompt')?.slice(0,2000):'')
    if(draft)setChats(items=>items.map(c=>c.id==='first'&&!c.draft&&!c.turns.length?{...c,draft}:c))
  },[])
  const thread = useRef<HTMLDivElement>(null)
  const chat=chats.find(c=>c.id===active)!
  const provider=useStudioProvider('chat',chat.second?2:1,{
    regie:regie?{priority:preferences.routing,providers:preferences.providers,change:setRouting}:undefined,
    prompt:chat.draft,primary:chat.primary,second:chat.second
  })
  const route=provider.route
  function setRouting(priority:Priority,providers:string[]) {
    const updated={...preferences,routing:priority,providers}
    if(!saveSettings(updated)) setPreferences(updated)
  }
  const reasoning=reasoningFor(chat.primary,chat.second,chat.effort)
  const approval=chat.approval ?? 'Ask first'
  const agent=chat.mode==='agent'
  const otherMode=agent ? 'classic' : 'agent'
  const battle=chat.mode==='battle'
  const hasTurns=!create && (chat.turns.length>0 || chat.battle.rounds.length>0)
  useEffect(()=>{
    if (thread.current) thread.current.scrollTop=thread.current.scrollHeight
  },[active,chat.turns.length,create])

  function update(patch:Partial<Chat>) {
    setChats(items=>items.map(c=>c.id===active ? {...c,...patch} : c))
  }
  function showChat() {
    if(view || create) router.push('/agent',{scroll:false})
    setDrawer(false)
  }
  function createSkill(kind:Creation) {
    router.push('/agent?create='+kind,{scroll:false})
  }
  function insertSkill(skill:Skill, options:SkillLaunch={}) {
    const guide=skill.guide?.map(([heading,text])=>heading+'\n'+text) ?? []
    const text=[skill.instruction,...guide].join('\n\n')
    const file=options.file
    const attachments=file?[{id:crypto.randomUUID(),file,name:file.name}]:[]
    if(file) setUploads(previous=>[...previous,...attachments])
    if(options.send && !provider.preview) {
      update({turns:[...chat.turns,makeTurn(text,attachments)]})
    } else {
      update({draft:[chat.draft.trimEnd(),text].filter(Boolean).join('\n\n'),assets:[...chat.assets,...attachments]})
    }
    setSkillUsage(recordSkillUse(skill.id,skillUsage))
    showChat()
    requestAnimationFrame(()=>prompt.current?.focus())
  }
  function openProject(project:string) {
    const previous=chats.find(c=>c.project===project && !c.archived)
    if(previous) selectChat(previous.id)
    else start('agent',project)
    showChat()
  }
  function saveSettings(next:Preferences) {
    try {
      storePreferences(next)
      setPreferences(next)
      return true
    } catch {return false}
  }
  function editProject(previous:string,name:string|undefined,model:string,pin:boolean) {
    const current=readPreferences()
    const options=current.projects.filter(item=>item.name!==previous)
    if(name && (pin || model)) options.push({name,model,pinned:pin})
    const next={...current,projects:options}
    if(!saveSettings(next)) return false
    if(name!==previous) {
      try {setProjects(changeProjectName(previous,name))}
      catch {saveSettings(current);return false}
      setChats(items=>items.map(item=>item.project===previous?{...item,project:name}:item))
    }
    return true
  }
  function start(mode:Mode, project?:string) {
    const model=regie && (preferences.projects.find(item=>item.name===project)?.model || preferences.model)
    const next=newChat(crypto.randomUUID(),mode,model || chat.primary,model===chat.second?'':chat.second)
    if(regie) {next.effort=preferences.effort;next.approval=preferences.approval}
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
    const route=provider.decide(text)
    if(route && provider.multiple)recordComparison(route,provider.owner)
    return {text,route,models:[route?.modelId || chat.primary,chat.second].filter(Boolean),assets,options:agent?undefined:chat.options,project:chat.project,effort:agent?reasoning?.value:undefined,approval:agent?approval:undefined}
  }
  function send() {
    if(provider.preview)return
    const text=chat.draft.trim()
    if (!text) return
    const turn=makeTurn(text,chat.assets)
    update({draft:'',assets:[],turns:[...chat.turns,turn]})
    prompt.current?.focus()
  }
  const toggleLabel=compact?'Expand sidebar':'Collapse sidebar'
  function searchChats() {
    setDrawer(false)
    setPanel('history')
  }
  function selectChat(id:string) {
    setActive(id)
    setChats(items=>items.map(item=>item.id===id && item.unread?{...item,unread:false}:item))
  }
  function chatAction(id:string,action:ChatAction) {
    const item=chats.find(c=>c.id===id)
    if(!item) return
    if(action==='rename' || action==='delete' || action==='share') {
      setChatModal({id,action})
    } else if(action==='copy') {
      if(!navigator.clipboard) {setChatModal({id,action:'share'});return}
      navigator.clipboard.writeText(transcript(item)).then(()=>setCopied(true),()=>setChatModal({id,action:'share'}))
    } else if(action==='fork') {
      const fork={...item,id:crypto.randomUUID(),title:'Fork of '+titleOf(item),archived:false,unread:false,pinned:false}
      setChats(items=>[fork,...items])
      setActive(fork.id)
      showChat()
    } else {
      const change=action==='pin'?{pinned:!item.pinned}:action==='unread'?{unread:!item.unread}:{archived:!item.archived}
      setChats(items=>items.map(c=>c.id===id?{...c,...change}:c))
      if(action==='archive' && !item.archived && id===active) start('agent')
    }
  }
  return <main className="pg pg-playground" data-collapsed={compact} data-drawer={drawer}>
    {mobile && drawer && <button className="pg-scrim" aria-label={ui("Dismiss sidebar")} tabIndex={-1} onClick={()=>setDrawer(false)}/>}
    <aside className={regie?'pg-rail regie-rail':'pg-rail'} aria-label={brand+' navigation'} onKeyDown={e=>{if(e.key==='Escape' && drawer && !e.currentTarget.querySelector(':popover-open')){setDrawer(false);e.currentTarget.querySelector<HTMLButtonElement>('.pg-sidebar-toggle')?.focus()}}}>
      <div className="pg-brand">
        {regie && <button className="regie-home" aria-label="Régie" title="Régie" aria-current={!view?'page':undefined} onClick={()=>{showChat();prompt.current?.focus()}}>
          <RegieMark/>
        </button>}
        <button className="pg-sidebar-toggle" title={compact ? undefined : toggleLabel} aria-label={toggleLabel} aria-expanded={!compact} aria-controls="pg-library" onClick={toggleSidebar}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="2.5" y="4" width="19" height="16" rx="3"/><path d="M9 4v16"/>
            <path d={compact?'m14 9 3 3-3 3':'m16 9-3 3 3 3'}/>
          </svg>
          {compact && <span className="pg-toggle-hint" aria-hidden="true">{toggleLabel}</span>}
        </button>
      </div>
      <button title={ui("Search chats")} aria-label={ui("Search chats")} onClick={searchChats}><VideoIcon name="search"/><span>{ui("Search chats")}</span></button>
      {regie ? <RegieSidebar compact={compact} projects={projects} sampleProject={sampleProjects[0]} active={view || create?'':active} view={view}
        settings={()=>{setDrawer(false);setPanel('settings')}}
        actions={{pinned,saved:savedProjects,chatAction,act:(name,action)=>{
          if(action==='pin') {
            const model=preferences.projects.find(item=>item.name===name)?.model || ''
            setPinError(!editProject(name,name,model,!pinned.includes(name)))
          } else {
            setDrawer(false)
            setProjectDialog({name,action})
          }
        }}}
        openView={next=>{setDrawer(false);router.push('/agent?view='+next,{scroll:false})}}
        createProject={()=>{setDrawer(false);setCreatingProject('new')}}
        chats={chats.map(c=>({id:c.id,title:titleOf(c),project:c.project,pinned:c.pinned,archived:c.archived,unread:c.unread})).filter(c=>c.title.trim())}
        openChat={id=>{selectChat(id);showChat()}}
        moveChat={(id,project)=>setChats(items=>items.map(c=>c.id===id?{...c,project}:c))}
        newChat={project=>{start('agent',project);showChat()}}/> : <>
      {(['agent','classic','battle'] as const).map(mode=><button key={mode} title={modeNames[mode]} aria-label={modeNames[mode]} aria-pressed={chat.mode===mode} onClick={()=>{switchMode(mode);setDrawer(false)}}>
        {mode==='battle'?<BattleIcon/>:<VideoIcon name={mode==='agent'?'agent':'chatBubble'}/>}<span>{modeNames[mode]}</span></button>)}
      <div id="pg-library" hidden={compact}><PlaygroundLibrary
        onNew={()=>{start(chat.mode);setDrawer(false)}}
        discussions={chats.filter(c=>titleOf(c).trim()).map(c=>({id:c.id,title:titleOf(c),folderId:c.folderId}))} active={active}
        open={id=>{setActive(id);setDrawer(false)}}
        move={(id,folderId)=>setChats(items=>items.map(c=>c.id===id?{...c,folderId}:c))}/></div>
      <a className="pg-catalog-link" href="/models" aria-label={ui("Model catalog")} title={ui("Model catalog")}><VideoIcon name="grid"/><span>{ui("Model catalog")}</span></a>
      </>}
    </aside>
    <section className="pg-canvas" inert={mobile && drawer} data-mode={chat.mode} data-empty={!hasTurns} data-directory={Boolean(view)} aria-label={view==='memory'?ui("Memory"):projectsView?ui("Projects"):view==='skills'?ui("Skills"):view==='plugins'?ui("Plugins"):view==='connectors'?ui("Connectors"):modeNames[chat.mode]}>
      {view==='memory' && <Memory useInChat={text=>{
        update({draft:[chat.draft.trimEnd(),text].filter(Boolean).join('\n\n')})
        showChat()
        requestAnimationFrame(()=>prompt.current?.focus())
      }}/>}
      {view==='plugins' && <PluginGallery mine={myCollection} changeTab={mine=>router.push('/agent?view=plugins'+(mine?'&tab=my':''),{scroll:false})}/>}
      {view==='connectors' && <Connectors mine={myCollection} changeTab={mine=>router.push('/agent?view=connectors'+(mine?'&tab=my':''),{scroll:false})}/>}
      {view==='skills' && <SkillGallery key={personal.length} personal={personal} mine={myCollection} usage={skillUsage}
        changeTab={mine=>router.push('/agent?view=skills'+(mine?'&tab=my':''),{scroll:false})}
        create={createSkill} useSkill={insertSkill}/>}
      {projectsView && <Projects projects={projects} create={()=>setCreatingProject('new')} open={openProject}/>}
      {!regie && <header className="pg-bar">
        <button className="pg-switch" onClick={()=>switchMode(otherMode)}><VideoIcon name={agent?'chatBubble':'agent'}/>{ui("Use")} {modeNames[otherMode].toLowerCase()}</button>
      </header>}
      {create ? <SkillCreator key={create} kind={create} personal={personal} cancel={showChat} save={skill=>{
        const saved=[skill,...readPersonalSkills()]
        if(!storePersonalSkills(saved)) return false
        setPersonal(saved)
        router.replace('/agent?view=skills&tab=my',{scroll:false})
        return true
      }}/> : battle ? <Battle key={active} state={chat.battle} draft={chat.draft} setDraft={draft=>update({draft})}
        update={change=>setChats(items=>items.map(c=>c.id===active?{...c,battle:change(c.battle)}:c))}
        connection={connection} setConnection={setConnection}/> : <>{hasTurns && <div ref={thread} className="pg-thread" role="region" aria-label={ui("Conversation")}>
        {chat.turns.map((t,i)=><article key={i}>
          <div className="pg-user"><small>{ui("You")}</small><p>{t.text}</p>{t.assets.map(a=><span className="pg-file" key={a.id}>{a.name}</span>)}</div>
          {t.exampleReply ? <div className="regie-example-reply"><small>Régie · Example</small><p>{t.exampleReply}</p></div> :
          <div className="pg-previews" role="region" aria-label={ui("Request preview")}>
            {t.route && <div className="pg-route-info"><strong>{t.route.provider || 'No route'}</strong> · {t.route.detail} {ui("· Preview only")}</div>}
            {t.models.map(id=><details key={id}><summary><span className="pg-dot"/><strong>{modelById(id).name}</strong><small>{ui("Request preview")}</small></summary>
              <p>{t.text}</p>
              {t.project && <p>{ui("Project ·")} {t.project}</p>}
              {t.effort && <p>{ui("Reasoning effort ·")} {t.effort}</p>}
              {t.approval && <p>{ui("Action approval ·")} {t.approval}</p>}
              {t.options && <p>{ui("Web search")} {t.options.web?'on':'off'} {ui("· URL extraction")} {t.options.extractUrls?'on':'off'}</p>}
              {i>0 && <p>{ui("Earlier messages included ·")} {i}</p>}
              {t.assets.length>0 && <p>{ui("Attachments ·")} {t.assets.map(a=>a.name).join(', ')}</p>}
            </details>)}
          </div>}
        </article>)}
      </div>}
      <div className="pg-center"><div className="pg-compose-wrap">
        {!hasTurns && <div className="pg-welcome"><Mark/><h1>{regie ? ui("What are we creating today?") : agent ? ui("What would you like to explore?") : ui("Start a conversation")}</h1></div>}
        <form className="pg-composer" onSubmit={e=>{e.preventDefault();send()}}>
          {chat.assets.length>0 && <div className="pg-attached">{chat.assets.map(a=><button key={a.id} type="button" aria-label={'Remove '+a.name} onClick={()=>update({assets:chat.assets.filter(item=>item.id!==a.id)})}>{a.name}<VideoIcon name="close"/></button>)}</div>}
          <div className="pg-provider-line"><textarea ref={prompt} aria-label={ui("Prompt")} rows={2} placeholder={agent?ui("Describe what you’d like to explore…"):ui("Write a message…")} value={chat.draft} onChange={e=>update({draft:e.target.value})}
          onKeyDown={e=>{if(e.key==='Enter' && !e.shiftKey && !e.nativeEvent.isComposing && (!regie || preferences.enterToSend || e.ctrlKey || e.metaKey)){e.preventDefault();send()}}}/>
            {provider.picker({price:'Local draft'})}
          </div>
          <div className={agent?'pg-controls regie-controls':'pg-controls'} data-routed={provider.multiple}>
            <div className={agent?'regie-pickers':'pg-pickers'}>
            <button type="button" title={ui("Add to chat")} aria-label={ui("Add to chat")} onClick={()=>setPanel('attachments')}><VideoIcon name={agent?'paperclip':'plus'}/></button>
            {!agent && <ClassicSettings options={chat.options} change={options=>update({options})}/>}
            <AgentModelMenu routing={provider.models} agent={agent} selected={chat.primary} comparing={Boolean(chat.second)} choose={id=>update({primary:id,second:id===chat.second?'':chat.second})}/>
            {agent && <div className="regie-policies">
              {reasoning&&<EffortPicker {...reasoning} model={[chat.primary,chat.second].filter(Boolean).map(id=>modelById(id).name).join(' + ')} change={level=>update({effort:level})}/>}
              <ApprovalPicker value={approval} change={mode=>update({approval:mode})}/>
            </div>}
            </div>
            <SendButton primary={route?.modelId || chat.primary} second={chat.second} disabled={!chat.draft.trim()} provider={provider}
              voice={!view && <VoiceInput compact key={active+':'+chat.mode+':'+chat.turns.length} append={text=>{
                setChats(items=>items.map(c=>c.id===active && c.turns.length===chat.turns.length
                  ? {...c,draft:c.draft.trim()?c.draft:text} : c))
                prompt.current?.focus()
              }}/>}/>
          </div>
        </form>
        {regie && <RegieTools project={chat.project || ''} projects={projects}
          createProject={()=>setCreatingProject('current')} chooseProject={project=>update({project})}
          personal={personal} createSkill={()=>createSkill('skill')} insertSkill={insertSkill}/>}
        {!regie && !hasTurns && agent && <div className="pg-suggestions">
          <button onClick={()=>{update({draft:suggestions[0]});prompt.current?.focus()}}><VideoIcon name="prompt"/>{ui("Write a brief")}</button>
          <a href="/image"><VideoIcon name="photo"/>{ui("Create an image")}</a><a href="/video"><VideoIcon name="camera"/>{ui("Make a video")}</a>
          <button onClick={()=>{update({draft:suggestions[(suggestions.indexOf(chat.draft)+1)%suggestions.length]});prompt.current?.focus()}}><VideoIcon name="frames"/>{ui("Inspire me")}</button>
        </div>}
        {!hasTurns && !agent && <div className="pg-suggestions">
          {([['prompt','Draft a message','Help me draft a message about '],['text','Summarize text','Summarize the following text: '],['chatBubble','Explain an idea','Explain the following idea in simple terms: ']] as const).map(([icon,label,draft])=>
            <button key={label} onClick={()=>{update({draft});prompt.current?.focus()}}><VideoIcon name={icon}/>{label}</button>)}
        </div>}
      </div></div>
      </>}
    </section>
    {copied && <div className="rg-chat-notice" role="status">{ui("Chat copied")}</div>}
    {selectedChat && chatModal && <ChatActionDialog action={chatModal.action} title={titleOf(selectedChat)}
      text={chatModal.action==='share'?transcript(selectedChat):''} close={()=>setChatModal(null)} confirm={name=>{
        const id=selectedChat.id
        if(chatModal.action==='delete') {
          setChats(items=>items.filter(item=>item.id!==id))
          if(id===active) start('agent')
        } else if(chatModal.action==='rename') {
          setChats(items=>items.map(item=>item.id===id?{...item,title:name}:item))
        }
        setChatModal(null)
      }}/>}
    {pinError && <div className="rg-pin-error" role="alert">{ui("Couldn’t save pinned projects.")} <button onClick={()=>setPinError(false)}>{ui("Dismiss")}</button></div>}
    {panel==='settings' && <RegieSettings value={preferences} save={next=>saveSettings({...next,projects:readPreferences().projects})} close={()=>setPanel(null)}/>}
    {projectDialog && <ProjectSettings target={projectDialog} projects={projects} sample={!savedProjects.includes(projectDialog.name)}
      model={preferences.projects.find(item=>item.name===projectDialog.name)?.model || ''}
      close={()=>setProjectDialog(null)}
      apply={(name,model)=>editProject(projectDialog.name,projectDialog.action==='delete'?undefined:name,model,pinned.includes(projectDialog.name))}/>}
    {creatingProject && <ProjectEditor projects={projects} close={()=>setCreatingProject(null)} create={name=>{
      setProjects(saveProject(name,savedProjects))
      setCreatingProject(null)
      if(creatingProject==='new') openProject(name)
      else update({project:name})
    }}/>}
    {panel==='history' && <ChatSearch active={active} chats={chats.map(c=>({
      id:c.id,mode:c.mode,title:titleOf(c),
      messages:[c.project||'',...c.turns.flatMap(t=>[t.text,t.exampleReply||'',...t.assets.map(a=>a.name)]),
        ...c.battle.rounds.flatMap(r=>[r.prompt,...r.replies.map(reply=>reply.text)]),c.draft]
    }))} close={()=>setPanel(null)} select={id=>{
      if(id){selectChat(id);setPanel(null)}else start(chat.mode)
      showChat()
      requestAnimationFrame(()=>prompt.current?.focus())
    }}/>}
    {panel==='attachments' && <AttachmentPicker current={chat.assets} uploads={uploads} addUploads={items=>setUploads(u=>[...u,...items])}
      apply={assets=>{update({assets});setPanel(null)}} close={()=>setPanel(null)}/>}
  </main>
}
