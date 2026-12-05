'use client'

import { useEffect, useRef, useState } from 'react'
import { VideoIcon } from '../video/video-media'
import { ChatDialog } from '../models/playground-dialogs'
import { ToolMenu, ToolSearch } from './tool-menu'
import { employees, preinstalled, studioSkills, type Skill } from './skill-library'
import { EmployeeDetails, PreinstalledDetails } from './skill-details'
import { SkillShowcase, type SkillLaunch } from './skill-showcase'
import { skillDemos } from './skill-demos'
import './skills.css'

export function SkillEditor({personal,save,close}:{
  personal:Skill[]; save:(skill:Skill)=>void; close:()=>void
}) {
  const [name,setName]=useState('')
  const [instruction,setInstruction]=useState('')
  const duplicate=personal.some(skill=>skill.name.toLowerCase()===name.trim().toLowerCase())
  const valid=name.trim() && instruction.trim() && !duplicate
  return <ChatDialog title="Create new skill" close={close}><form className="regie-tool-editor" onSubmit={event=>{
    event.preventDefault()
    if(valid) save({id:crypto.randomUUID(),name:name.trim(),instruction:instruction.trim(),categories:['Personal']})
  }}>
    <label htmlFor="skill-name">Skill name</label>
    <input id="skill-name" className="pg-search" autoFocus maxLength={80} value={name} onChange={event=>setName(event.target.value)} />
    <label htmlFor="skill-instructions">Instructions</label>
    <textarea id="skill-instructions" className="pg-search" aria-label="Skill instructions" value={instruction} onChange={event=>setInstruction(event.target.value)}/>
    {duplicate && <small role="status">A skill with this name already exists.</small>}
    <button className="pg-solid" disabled={!valid}>Create skill</button>
  </form></ChatDialog>
}

const featured=[studioSkills.find(skill=>skill.id==='product-ugc')!,studioSkills.find(skill=>skill.id==='short-drama')!,studioSkills[0]]
const categories=[...new Set(studioSkills.flatMap(skill=>skill.categories))]
const sortIcons={Relevance:'grid',Trending:'trend',Popular:'auto',Newest:'clock'} as const

export function SkillGallery({personal,mine,changeTab,create,useSkill,usage}:{
  personal:Skill[]; mine:boolean; changeTab:(mine:boolean)=>void; create:()=>void; useSkill:(skill:Skill,options?:SkillLaunch)=>void; usage:Record<string,number[]>
}) {
  const [index,setIndex]=useState(0)
  const [query,setQuery]=useState('')
  const [category,setCategory]=useState('')
  const [categoryQuery,setCategoryQuery]=useState('')
  const [sort,setSort]=useState('Relevance')
  const [detail,setDetail]=useState<Skill|null>(null)
  useEffect(()=>{
    function openLinkedSkill(event?:HashChangeEvent) {
      const id=new URLSearchParams(location.hash.slice(1)).get('skill')
      if(mine && id) setDetail([...employees,...preinstalled].find(skill=>skill.id===id) ?? null)
      else if(event) setDetail(null)
    }
    openLinkedSkill()
    window.addEventListener('hashchange',openLinkedSkill)
    return ()=>window.removeEventListener('hashchange',openLinkedSkill)
  },[mine])
  function closeDetail() {
    if(location.hash.startsWith('#skill=')) history.replaceState(history.state,'',location.pathname+location.search)
    setDetail(null)
  }
  function startDetail(example?:string) {
    if(!detail) return
    closeDetail()
    useSkill(example?{...detail,instruction:[detail.instruction,example].join('\n\n')}:detail)
  }
  const [scrolled,setScrolled]=useState(false)
  const hero=useRef<HTMLElement>(null)
  const slide=featured[index]
  const needle=query.trim().toLowerCase()
  const categoryOptions=['All categories',...categories].filter(name=>name.toLowerCase().includes(categoryQuery.trim().toLowerCase()))
  function matches(skill:Skill) {
    return [skill.name,skill.instruction,...skill.categories].join(' ').toLowerCase().includes(needle)
  }
  const filtered=studioSkills.filter(skill=>matches(skill) && (!category || skill.categories.includes(category)))
  function score(skill:Skill) {
    const uses=usage[skill.id] || []
    if(sort==='Trending') return uses.filter(time=>time>Date.now()-7*86400000).length
    if(sort==='Popular') return uses.length
    return 0
  }
  filtered.sort((a,b)=>sort==='Newest' ? studioSkills.indexOf(b)-studioSkills.indexOf(a) : score(b)-score(a))
  const groups=[{title:'Created by you',items:personal},{title:'Employees',items:employees},{title:'Preinstalled',items:preinstalled}]
  const createButton=<button className="sk-create" onClick={create}><VideoIcon name="plus"/>Create new</button>
  return <div className="skill-gallery" onScroll={event=>setScrolled(event.currentTarget.scrollTop >= (hero.current?.offsetHeight ?? Infinity))}>
    <section className="sk-hero" ref={hero} aria-label="Featured skills" style={{backgroundImage:`url("${slide.image}")`}}>
      <div className="sk-intro"><h1>Explore skills</h1>
        <p><VideoIcon name="auto"/>Start a brief with a ready-made workflow.</p>
        <p><VideoIcon name="prompt"/>Save your own instructions for the next project.</p>
        {createButton}
      </div>
      <div className="sk-feature">
        <div className="sk-dots">{featured.map((item,i)=><button key={item.id} aria-label={'Feature '+item.name} aria-pressed={i===index} onClick={()=>setIndex(i)}/>)}</div>
        <div className="sk-arrows">{[-1,1].map(step=><button key={step} aria-label={step<0?'Previous skill':'Next skill'} onClick={()=>setIndex((index+step+featured.length)%featured.length)}><VideoIcon name="arrow"/></button>)}</div>
        <div className="sk-feature-info" aria-live="polite"><strong>{slide.name}</strong><p>{slide.instruction}</p>
          <button onClick={()=>setDetail(slide)}>Open <VideoIcon name="arrow"/></button>
        </div>
      </div>
    </section>
    <div className="sk-controls" data-stuck={scrolled}>
      <div className="sk-tabs" role="group" aria-label="Skill collection">{['Explore','My skills'].map((tab,i)=>
        <button key={tab} aria-pressed={mine===Boolean(i)} onClick={()=>{setQuery('');changeTab(Boolean(i))}}>{tab}</button>)}</div>
      <div className="sk-filters"><ToolSearch label="Search skills" value={query} change={setQuery}/>
        {!mine && <div className="sk-selects" onKeyDown={event=>{
          const panel=event.target instanceof HTMLElement && event.target.closest('[popover]')
          if(!panel || !['ArrowDown','ArrowUp'].includes(event.key)) return
          const options=Array.from(panel.querySelectorAll<HTMLButtonElement>('button'))
          if(!options.length) return
          event.preventDefault()
          const current=options.indexOf(document.activeElement as HTMLButtonElement)
          const next=event.key==='ArrowDown'?current+1:(current<0?0:current)-1
          options[(next+options.length)%options.length].focus()
        }}>
          <ToolMenu title="Category" label={category || 'Category'} icon="grid" variant="category" onOpen={()=>setCategoryQuery('')}>{close=><>
            <ToolSearch label="Search categories" value={categoryQuery} change={setCategoryQuery}/>
            {categoryOptions.map(name=>{
              const value=name==='All categories'?'':name
              return <button key={name} type="button" aria-pressed={category===value} onClick={()=>{setCategory(value);close()}}>
                {name}{category===value && <VideoIcon name="check"/>}
              </button>
            })}
            {!categoryOptions.length && <p className="regie-tool-empty" role="status">No matching categories</p>}
          </>}</ToolMenu>
          <ToolMenu title="Sort skills" label={sort} icon="filter" variant="sort">{close=><>
            {Object.entries(sortIcons).map(([name,icon])=><button key={name} type="button" aria-pressed={sort===name} onClick={()=>{setSort(name);close()}}>
              <VideoIcon name={icon}/>{name}{sort===name && <VideoIcon name="check"/>}
            </button>)}
          </>}</ToolMenu>
        </div>}
        {scrolled && createButton}
      </div>
    </div>
    <div className="sk-body">
      {mine ? <>
        {groups.map(({title,items})=>{
          const visible=items.filter(matches)
          if(!visible.length) return null
          return <section key={title}><h2>{title}</h2><div className="sk-grid">{visible.map(skill=>
            <button key={skill.id} className="sk-mini" onClick={()=>setDetail(skill)}><span className="sk-mini-icon"><VideoIcon name={title==='Employees'?'agent':'auto'}/></span>
              <strong>{skill.name}</strong><p>{skill.instruction}</p></button>)}</div></section>
        })}
        {!groups.some(group=>group.items.some(matches)) && <p role="status">No matching skills.</p>}
      </> : <>
        <section><h2><VideoIcon name="auto"/>Skills by Esquisse</h2>
          <div className="sk-grid">{filtered.map(skill=><button className="sk-card" key={skill.id} onClick={()=>setDetail(skill)}>
            <img src={skill.image} alt="" loading="lazy"/><strong>{skill.name}</strong><p>{skill.instruction}</p>
            <span className="sk-tags">{skill.categories.map(label=><span key={label}>{label}</span>)}</span>
          </button>)}</div>
          {!filtered.length && <p role="status">No matching skills.</p>}
        </section>
        {!needle && !category && <section><h2><VideoIcon name="web"/>Made by community</h2>
          <div className="sk-community"><p>No community skills in this catalog yet.</p>
          </div></section>}
      </>}
    </div>
    {detail && (detail.guide ? <EmployeeDetails key={detail.id} skill={detail} uses={usage[detail.id]?.length ?? 0} close={closeDetail} start={startDetail}/> :
      detail.examples ? <PreinstalledDetails key={detail.id} skill={detail} close={closeDetail} start={startDetail}/> :
      detail.image && skillDemos[detail.id] ? <SkillShowcase key={detail.id} skill={detail} demo={skillDemos[detail.id]} close={closeDetail} launch={(skill,options)=>{closeDetail();useSkill(skill,options)}}/> : <ChatDialog title={detail.name} close={closeDetail}>
      {detail.image && <img className="sk-detail-art" src={detail.image} alt=""/>}
      <p>{detail.instruction}</p><button className="pg-solid" onClick={()=>{setDetail(null);useSkill(detail)}}>Use in chat</button>
    </ChatDialog>)}
  </div>
}
