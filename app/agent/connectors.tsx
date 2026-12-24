'use client'
import { useCopy } from '../i18n'

import { useEffect, useRef, useState } from 'react'
import { ChatDialog } from '../models/playground-dialogs'
import { VideoIcon } from '../video/video-media'
import { allApps, appEndpoint, connectorGroups, readLibrary, workflows, writeLibrary, type Connector } from './connector-catalog'
import { ToolMenu, ToolSearch } from './tool-menu'
import { connectorProfiles } from '../../lib/connector-profiles'
import './connectors.css'

function AppIcon({item}:{item:Connector}) {
  return <i className="cn-icon" aria-hidden="true" data-icon={item.icon}>
    {item.icon ? <img src={'/connector-icons/'+item.icon+'.svg'} alt=""/> :
      item.endpoint ? <VideoIcon name="workflow"/> : <b>{item.name==='X'?'𝕏':item.name.split(/\s/).map(s=>s[0]).join('').slice(0,2)}</b>}
  </i>
}

const branches=[
  ['Discord Bot','LinkedIn','TikTok','OpenAI Whisper'],['Supabase','GitHub','Dropbox'],
  ['WhatsApp Business','Google Drive','YouTube Data','Slack'],['Notion','Telegram','Linear']
]
function Network() {
  const ui=useCopy()
  return <div className="cn-network" aria-hidden="true">
    <svg viewBox="0 0 600 280" preserveAspectRatio="none">
      <path d="M25 14 Q135 138 300 140 Q470 136 575 14 M25 266 Q135 142 300 140 Q470 144 575 266"/>
    </svg>
    {branches.map((names,branch)=>names.map((name,i)=>{
      const left=[4,14,25,37][i],top=[5,24,39,47][i]
      return <span key={name} style={{left:(branch<2?left:100-left)+'%',top:(branch%2?100-top:top)+'%'}}><AppIcon item={allApps.find(app=>app.name===name)!}/></span>
    }))}
    <div className="cn-hub"><img src="/esquisse-logo.png" alt=""/><strong>{ui("Connectors")}</strong></div>
  </div>
}

function WorkflowArt({app}:{app:string}) {
  const ui=useCopy()
  return <div className="cn-art" data-app={app} aria-hidden="true">
    {app==='Meta Ads' && <>
      {['/atelier.webp','/studies/chrome.webp','/studies/coupe.webp','/studies/iris.webp','/studies/concrete.webp','/studies/portrait.webp']
        .map(src=><img key={src} src={src} alt=""/>)}
      <img className="cn-meta" src="/connector-icons/meta-icon.svg" alt=""/>
    </>}
    {app==='Telegram' && <div className="cn-phone">
      <b><img src="/esquisse-logo.png" alt=""/>Régie</b>
      <span>{ui("Try a softer palette for the campaign.")}</span>
      <div><img src="/studies/portrait.webp" alt=""/>{ui("Here’s a new direction.")}</div>
    </div>}
    {app==='TikTok' && <>
      <img src="/motion/groove.webp" alt=""/><span>♪ &nbsp; TikTok draft</span>
      <div className="cn-draft">{ui("Cut to the beat. Keep the last frame for the release date.")}<b>Régie <VideoIcon name="arrow"/></b></div>
    </>}
    {app==='Slack' && <div className="cn-channel">
      <b># &nbsp; creative-team</b>
      <span><img src="/esquisse-logo.png" alt=""/>Régie &nbsp; · &nbsp; 10:34</span>
      {ui("First cut is ready for review.")}
      <div><img src="/studies/concrete.webp" alt=""/><img src="/studies/wave.webp" alt=""/></div>
      <small>▶ &nbsp; campaign_v02.mp4</small>
    </div>}
  </div>
}

function ConnectionProfile({item,saved,connected,toggleSave}:{item:Connector;saved:boolean;connected:boolean;toggleSave:()=>void}) {
  const ui=useCopy()
  const [pending,setPending]=useState(false)
  const [message,setMessage]=useState('')
  const request=useRef<AbortController|null>(null)
  useEffect(()=>()=>request.current?.abort(),[])
  const profile=connectorProfiles[item.name]
  async function connect() {
    if(request.current) return
    const controller=new AbortController()
    request.current=controller
    setPending(true);setMessage('')
    try {
      const response=await fetch('/api/connectors',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:item.name}),signal:controller.signal})
      const result=await response.json()
      if(!response.ok) throw Error(result.error || 'Could not start authorization.')
      if(!controller.signal.aborted) window.location.assign(result.url)
    } catch (reason) {
      if(!controller.signal.aborted) {setMessage(reason instanceof Error?reason.message:'Connection interrupted.');setPending(false)}
    } finally {request.current=null}
  }
  return <div className="cn-profile">
    <AppIcon item={item}/><p>{item.detail}</p>
    <div className="cn-account-actions">
      {profile.slug && <button className="sk-create" disabled={pending || connected} onClick={connect}>
        {pending && <i aria-hidden="true"/>}{connected?ui("Connected"):pending?ui("Connecting…"):ui("Connect")}</button>}
      <button onClick={toggleSave}>{saved?ui("Remove saved app"):ui("Save to My connectors")}</button>
    </div>
    {message && <small role="alert">{message}</small>}
    <section className="cn-features"><h3>{ui("Features")}</h3><ul>{profile.features.map(feature=><li key={feature}><VideoIcon name="workflow"/>{feature}</li>)}</ul></section>
    <section className="cn-links"><h3>{ui("Links")}</h3><div>
      <a href={profile.website} target="_blank" rel="noreferrer"><VideoIcon name="web"/>{ui("Website")}</a>
      <a href={profile.docs} target="_blank" rel="noreferrer"><VideoIcon name="book"/>{ui("Documentation")}</a>
      <a href={profile.support} target="_blank" rel="noreferrer"><VideoIcon name="chatBubble"/>{ui("Support")}</a>
    </div></section>
    <small>{profile.slug?ui("Account authorization via Pipedream"):ui("Planned studio integration")}</small>
  </div>
}

type Dialog = {kind:'app';item:Connector}|{kind:'workflow';item:typeof workflows[number]}|{kind:'custom'}
export function Connectors({mine,changeTab}:{mine:boolean;changeTab:(mine:boolean)=>void}) {
  const ui=useCopy()
  const [library,setLibrary]=useState<Connector[]>([])
  const [accounts,setAccounts]=useState<string[]>([])
  const [accountNotice,setAccountNotice]=useState('')
  const [query,setQuery]=useState('')
  const [category,setCategory]=useState('')
  const [categoryQuery,setCategoryQuery]=useState('')
  const [dialog,setDialog]=useState<Dialog|null>(null)
  const [name,setName]=useState('')
  const [url,setUrl]=useState('')
  const [error,setError]=useState('')
  const [stuck,setStuck]=useState(false)
  const hero=useRef<HTMLElement>(null)
  useEffect(()=>{
    let active:AbortController|undefined
    async function refreshAccounts() {
      active?.abort()
      const controller=new AbortController()
      active=controller
      try {
        const response=await fetch('/api/connectors',{cache:'no-store',signal:controller.signal})
        if(!response.ok) throw Error()
        const data=await response.json()
        setAccounts(data.apps)
        const cancelled=new URLSearchParams(location.search).get('connection')==='cancelled'
        setAccountNotice(cancelled?'Authorization did not finish. Choose a connector to try again.':'')
      } catch {if(!controller.signal.aborted) setAccountNotice('Connected accounts could not be refreshed.')}
    }
    void refreshAccounts()
    window.addEventListener('focus',refreshAccounts)
    return ()=>{active?.abort();window.removeEventListener('focus',refreshAccounts)}
  },[mine])
  useEffect(()=>{
    function refresh() {
      try {setLibrary(readLibrary())} catch {setError('The connector library could not be read from this browser.')}
    }
    refresh()
    window.addEventListener('storage',refresh)
    return ()=>window.removeEventListener('storage',refresh)
  },[])
  function open(next:Dialog) {setError('');setDialog(next)}
  function mutate(change:(current:Connector[])=>Connector[]) {
    try {
      const next=change(readLibrary())
      writeLibrary(next);setLibrary(next);setDialog(null);setError('')
    } catch {setError('Could not save this change in your browser.')}
  }
  function addEndpoint() {
    let endpoint:URL
    try {endpoint=new URL(url.trim())} catch {setError('Enter the full server URL.');return}
    if(!['https:','http:'].includes(endpoint.protocol) || endpoint.username || endpoint.password || endpoint.search || endpoint.hash) {
      setError('Use an HTTP or HTTPS server URL without credentials, a query or a fragment.');return
    }
    const label=name.trim()
    if(!label) {setError('Enter a server name.');return}
    if([...allApps,...library].some(item=>item.name.toLowerCase()===label.toLowerCase() || item.endpoint===endpoint.href)) {
      setError('This name or endpoint is already in the catalog.');return
    }
    mutate(current=>[...current,appEndpoint(label,endpoint.href)])
  }
  const addButton=<button className="sk-create" onClick={()=>{setName('');setUrl('');open({kind:'custom'})}}><VideoIcon name="auto"/>{ui("Add custom MCP")}</button>
  const needle=query.trim().toLowerCase()
  function matches(item:Connector) {return (item.name+' '+item.detail).toLowerCase().includes(needle)}
  const listedGroups=mine?[...connectorGroups,{title:'Custom MCP',icon:'workflow' as const,apps:library.filter(app=>app.endpoint)}]:connectorGroups
  const categories=['All categories',...listedGroups.map(group=>group.title)].filter(title=>title.toLowerCase().includes(categoryQuery.trim().toLowerCase()))
  const groups=listedGroups.filter(group=>!category || category===group.title)
    .map(group=>({...group,apps:group.apps.filter(item=>matches(item) && (!mine || accounts.includes(item.name) || library.some(app=>app.name===item.name)))}))
    .filter(group=>group.apps.length)
  const selected=dialog?.kind==='app'?dialog.item:undefined
  const saved=selected && library.some(item=>item.name===selected.name)
  return <div className="skill-gallery cn-page" onScroll={e=>setStuck(e.currentTarget.scrollTop >= (hero.current?.offsetHeight ?? Infinity))}>
    <section className="cn-hero" ref={hero}><div className="cn-copy"><h1>{ui("Connect Régie")}<br/>{ui("to your apps")}</h1>
      <p><VideoIcon name="workflow"/>{ui("Find the apps your team works with.")}</p>
      <p><VideoIcon name="grid"/>{ui("Explore workflows across your creative tools.")}</p>
      <p><VideoIcon name="code"/>{ui("Add a custom MCP server to your library.")}</p>
      {addButton}</div><Network/></section>
    <div className="sk-controls" data-stuck={stuck}>
      <div className="sk-tabs" role="group" aria-label={ui("Connector collection")}>{['Explore','My connectors'].map((tab,i)=>
        <button key={tab} aria-pressed={mine===Boolean(i)} onClick={()=>{setQuery('');setCategory('');changeTab(Boolean(i))}}>{tab}</button>)}</div>
      <div className="sk-filters"><ToolSearch label="Search connectors" value={query} change={setQuery}/>
        <div className="sk-selects"><ToolMenu title={ui("Connector category")} label={category || 'Category'} variant="category" icon="grid" onOpen={()=>setCategoryQuery('')}>{close=><>
          <ToolSearch label="Search categories" value={categoryQuery} change={setCategoryQuery}/>
          {categories.map(title=>{
            const value=title==='All categories'?'':title
            return <button key={title} aria-pressed={value===category} onClick={()=>{setCategory(value);close()}}>{title}{value===category && <VideoIcon name="check"/>}</button>
          })}
          {!categories.length && <p className="regie-tool-empty" role="status">{ui("No matching categories")}</p>}
        </>}</ToolMenu></div>
        {stuck && addButton}
      </div>
    </div>
    <div className="sk-body cn-body">
      {accountNotice && <p role="status">{accountNotice}</p>}
      {!mine && !needle && !category && <section><h2><VideoIcon name="auto"/>{ui("Best connector workflows")}</h2>
        <div className="cn-workflows">{workflows.map(flow=><button key={flow.name} onClick={()=>open({kind:'workflow',item:flow})}>
          <WorkflowArt app={flow.app}/>
          <strong><AppIcon item={allApps.find(app=>app.name===flow.app)!}/>{flow.name}</strong></button>)}</div></section>}
      {groups.map(group=><section key={group.title}><h2><VideoIcon name={group.icon}/>{group.title}</h2><div className="cn-grid">
        {group.apps.map(item=><button className="cn-card" key={item.name} onClick={()=>open({kind:'app',item})}><AppIcon item={item}/>
          <span><strong>{item.name} {accounts.includes(item.name)?<em>{ui("Connected")}</em>:library.some(app=>app.name===item.name)?<em>{ui("Saved")}</em>:!item.endpoint && !connectorProfiles[item.name]?.slug && <em>{ui("Planned")}</em>}</strong><small>{item.endpoint || item.detail}</small></span><i><VideoIcon name={accounts.includes(item.name)?'check':mine?'arrow':'plus'}/></i></button>)}
      </div></section>)}
      {!groups.length && <div className="cn-empty" role="status"><span>{ui("No connectors found")}</span>
        {(needle || category) && <button className="sd-button" onClick={()=>{setQuery('');setCategory('')}}>{ui("Clear filters")}</button>}</div>}
      {error && !dialog && <p role="alert">{error}</p>}
    </div>
    {dialog && <ChatDialog title={selected?.name ?? (dialog.kind==='workflow'?dialog.item.name:'Add custom MCP')} close={()=>setDialog(null)}>
      <div className="cn-dialog">
        {selected && (selected.endpoint ? <><AppIcon item={selected}/><p>{selected.detail}</p><code>{selected.endpoint}</code>
          <small>{ui("Endpoint saved locally. Server execution is not enabled.")}</small>
          <button className="pg-solid" onClick={()=>mutate(current=>current.filter(item=>item.name!==selected.name))}>{ui("Remove from My connectors")}</button></> :
          <ConnectionProfile key={selected.name} item={selected} connected={accounts.includes(selected.name)} saved={Boolean(saved)}
            toggleSave={()=>mutate(current=>saved?current.filter(item=>item.name!==selected.name):[...current.filter(item=>item.name!==selected.name),selected])}/>)}
        {dialog.kind==='workflow' && <><p>{dialog.item.detail}</p>{[dialog.item.app,dialog.item.tool].map(name=>{
          const item=allApps.find(app=>app.name===name)!
          return <button className="cn-flow-app" key={name} onClick={()=>open({kind:'app',item})}><AppIcon item={item}/>{name}<VideoIcon name="arrow"/></button>
        })}</>}
        {dialog.kind==='custom' && <form onSubmit={e=>{e.preventDefault();addEndpoint()}}>
          <label>{ui("Server name")}<input className="pg-search" autoFocus required maxLength={80} value={name} onChange={e=>setName(e.target.value)} placeholder={ui("Studio tools")}/></label>
          <label>{ui("Server URL")}<input className="pg-search" type="url" required value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://studio.example/mcp"/></label>
          <small>{ui("Save the endpoint in this browser. Authentication and tool execution are planned.")}</small>
          <button className="pg-solid">{ui("Save MCP server")}</button></form>}
        {error && <p role="alert">{error}</p>}
      </div></ChatDialog>}
  </div>
}
