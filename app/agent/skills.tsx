'use client'
import { useCopy } from '../i18n'

import { useEffect, useState } from 'react'
import { VideoIcon } from '../video/video-media'
import { ChatDialog } from '../models/playground-dialogs'
import { GalleryControls } from './gallery-controls'
import { ToolMenu } from './tool-menu'
import { employees, preinstalled, studioSkills, type Skill } from './skill-library'
import { EmployeeDetails, PreinstalledDetails } from './skill-details'
import { SkillShowcase, type SkillLaunch } from './skill-showcase'
import { skillDemos } from './skill-demos'
import type { Creation } from './skill-creator'
import './skills.css'

const actions=[
  ['employee','agent','Employee','Combine a role, instructions and skills'],
  ['skill','auto','Skill','Save a reusable prompt or workflow'],
  ['upload','upload','Upload a skill','Import a .zip, .skill or SKILL.md file']
] as const
const featured=['product-ugc','short-drama','cinema']
const templates:Skill[]=[
  {id:'storyboard',name:'Storyboard artist',categories:['Film'],instruction:'Break my idea into six storyboard panels. For each panel, specify the subject, camera angle, lighting, and the movement that leads into the next panel.'},
  {id:'light-study',name:'Lighting study',categories:['Production'],instruction:'Design three lighting setups for the same subject. Include the key light position, diffusion, background and exposure cues for each look.'},
  {id:'motion-language',name:'Camera movement',categories:['Film'],instruction:'Translate my shot description into precise camera directions. Give the opening frame, lens, movement, speed and end frame.'},
  {id:'sound-design',name:'Sound designer',categories:['Production'],instruction:'Map the action in my scene to a timed sound cue sheet. Separate the room tone, foley, music and silence.'},
  {id:'launch-copy',name:'Campaign copy',categories:['Marketing','Social'],instruction:'Write three launch captions for my audience. Give each a distinct opening, a concrete product detail and a short call to action.'}
]
const collection=[employees[0],templates[0],employees[1],preinstalled[0],templates[1],employees[2],preinstalled[1],templates[4],templates[2],preinstalled[2],preinstalled[3],templates[3]]
const categories=[...new Set([...studioSkills,...collection].flatMap(skill=>skill.categories))]
const categoryIcons={'E-commerce':'box',Marketing:'trend',Social:'chatBubble',Film:'film',Production:'sliders'} as const
const sortIcons={Relevance:'grid',Trending:'trend',Popular:'auto',Newest:'clock'} as const

function MiniSkill({skill,uses,open}:{skill:Skill;uses:number;open:()=>void}) {
  const ui=useCopy()
  const personal=skill.categories.includes('Personal')
  const employee=skill.guide || skill.employee
  return <button className="sk-mini" data-persona={employee?skill.id:undefined} onClick={open}>
    <span className="sk-mini-icon" aria-hidden="true">{employee ?
      <svg viewBox="0 0 64 58" fill="currentColor">
        <path d="M22 18C18 6 26 1 34 1s14 6 13 14l3 6-4 1c0 5-2 7-7 6l1 5 10 5 6 18H5l4-16 15-8 2-6z"/>
        <path opacity=".36" fill="#070610" d="M23 18 21 9l8-7 11 1 6 7-7-2-2 7-6-2 1 10-6 4zm2 12 13 10-1 16-14-2-7-18zm16 3 6 7-5 13-2-13z"/>
        <path opacity=".8" fill="#fff" d="m24 32 12 8-5 6zm17 1 4 3-4 9-2-5z"/>
        <path fill="#221d32" d="m36 51 9-16h18l-9 18H36z"/>
      </svg> : <VideoIcon name={personal?'prompt':'auto'}/>}</span>
    <strong>{skill.name}</strong>
    <span className="sk-summary">{skill.instruction}</span>
    <span className="sk-foot"><span>{employee?ui("AI Employee"):ui("Skill")}</span>
      <span title={ui("Uses on this device")}><VideoIcon name="trend"/>{uses} {uses===1?'use':'uses'}</span>
      <span>{personal?ui("You"):skill.categories[0]}</span>
    </span>
  </button>
}

export function SkillGallery({personal,mine,changeTab,create,useSkill,usage}:{
  personal:Skill[]; mine:boolean; changeTab:(mine:boolean)=>void; create:(kind:Creation)=>void; useSkill:(skill:Skill,options?:SkillLaunch)=>void; usage:Record<string,number[]>
}) {
  const ui=useCopy()
  const [showAll,setShowAll]=useState(false)
  const [query,setQuery]=useState('')
  const [category,setCategory]=useState('')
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
  const needle=query.trim().toLowerCase()
  function matches(skill:Skill) {
    return [skill.name,skill.instruction,...skill.categories].join(' ').toLowerCase().includes(needle)
  }
  function score(skill:Skill) {
    const uses=usage[skill.id] || []
    if(sort==='Trending') return uses.filter(time=>time>Date.now()-7*86400000).length
    if(sort==='Popular') return uses.length
    return 0
  }
  function results(items:Skill[]) {
    const visible=items.filter(skill=>matches(skill) && (mine || !category || skill.categories.includes(category)))
    return sort==='Newest' ? visible.reverse() : visible.sort((a,b)=>score(b)-score(a))
  }
  const browsing=!needle && !category && sort==='Relevance'
  const filtered=results(studioSkills)
  const cards=browsing && !showAll ? featured.map(id=>studioSkills.find(skill=>skill.id===id)!) : filtered
  const community=results(collection)
  function mini(skill:Skill) {
    return <MiniSkill key={skill.id} skill={skill} uses={usage[skill.id]?.length ?? 0} open={()=>setDetail(skill)}/>
  }
  const groups=[{title:'Created by you',items:personal},{title:'Employees',items:employees},{title:'Preinstalled',items:preinstalled}]
  return <div className="skill-gallery">
    <h1 className="sr-only">{ui("Skills")}</h1>
    <GalleryControls kind="skills" mine={mine} changeTab={changeTab} categories={categories}
      category={category} setCategory={setCategory} sortIcons={sortIcons} sort={sort} setSort={setSort} query={query} setQuery={setQuery}>
      <ToolMenu title={ui("Create new")} label="Create new" icon="plus" variant="create">{close=>
        actions.map(([kind,icon,label,description])=><button type="button" key={kind} aria-label={label} onClick={()=>{close();create(kind)}}>
          <i><VideoIcon name={icon}/></i><span><strong>{label}</strong><small>{description}</small></span>
        </button>)
      }</ToolMenu>
    </GalleryControls>
    <div className="sk-body">
      {mine ? <>
        {groups.map(({title,items})=>{
          const visible=items.filter(matches)
          if(!visible.length) return null
          return <section key={title}><h2>{title}</h2><div className="sk-grid">{visible.map(mini)}</div></section>
        })}
        {!groups.some(group=>group.items.some(matches)) && <p role="status">{ui("No matching skills.")}</p>}
      </> : <>
        {cards.length>0 && <section>
          <div className="sk-heading"><h2><VideoIcon name="auto"/>{ui("Skills by Esquisse")}</h2>
            {browsing && <button aria-expanded={showAll} onClick={()=>setShowAll(!showAll)}>{showAll?ui("Show less"):ui("See all")}<VideoIcon name="arrow"/></button>}
          </div>
          <div className="sk-showcase">{cards.map(skill=><button className="sk-card" key={skill.id} onClick={()=>setDetail(skill)}>
            <img src={skill.image} alt="" loading="lazy"/><strong>{skill.name}</strong><span className="sk-summary">{skill.instruction}</span>
            <span className="sk-tags"><span><b>/</b>{skill.id}</span>{skill.categories.map(label=><span key={label}>
              <VideoIcon name={categoryIcons[label as keyof typeof categoryIcons] ?? 'grid'}/>{label}</span>)}</span>
          </button>)}</div>
        </section>}
        {community.length>0 && <section>
          <div className="sk-heading"><h2><VideoIcon name="web"/>{ui("Made by community")} <small title={ui("Sample collection by Esquisse")}>{ui("Preview")}</small></h2></div>
          <div className="sk-grid">{community.map(mini)}</div>
        </section>}
        {!cards.length && !community.length && <p role="status">{ui("No matching skills.")}</p>}
      </>}
    </div>
    {detail && (detail.guide ? <EmployeeDetails key={detail.id} skill={detail} uses={usage[detail.id]?.length ?? 0} close={closeDetail} start={startDetail}/> :
      detail.examples ? <PreinstalledDetails key={detail.id} skill={detail} close={closeDetail} start={startDetail}/> :
      detail.image && skillDemos[detail.id] ? <SkillShowcase key={detail.id} skill={detail} demo={skillDemos[detail.id]} close={closeDetail} launch={(skill,options)=>{closeDetail();useSkill(skill,options)}}/> : <ChatDialog title={detail.name} close={closeDetail}>
      {detail.image && <img className="sk-detail-art" src={detail.image} alt=""/>}
      <p className="sk-instructions">{detail.instruction}</p><button className="pg-solid" onClick={()=>{setDetail(null);useSkill(detail)}}>{ui("Use in chat")}</button>
    </ChatDialog>)}
  </div>
}
