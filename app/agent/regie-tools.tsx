'use client'
import { Label, useCopy } from '../i18n'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { VideoIcon } from '../video/video-media'
import { ToolMenu, ToolSearch } from './tool-menu'

import { preinstalled, studioSkills, employees, type Skill } from './skill-library'

export function RegieTools({project, projects, chooseProject, createProject, personal, createSkill, insertSkill}: {
  project:string; projects:string[]; chooseProject:(name:string)=>void; createProject:()=>void
  personal:Skill[]; createSkill:()=>void; insertSkill:(skill:Skill)=>void
}) {
  const ui=useCopy()
  const [skillQuery,setSkillQuery] = useState('')
  const [connectorQuery,setConnectorQuery] = useState('')
  const [accounts,setAccounts] = useState<string[]>([])
  const [accountStatus,setAccountStatus] = useState('')
  const request = useRef<AbortController|null>(null)
  useEffect(()=>()=>request.current?.abort(),[])
  async function refreshConnectors() {
    request.current?.abort()
    const controller=new AbortController()
    request.current=controller
    setConnectorQuery('')
    setAccountStatus('Loading accounts…')
    try {
      const response=await fetch('/api/connectors',{cache:'no-store',signal:controller.signal})
      if(!response.ok) throw Error()
      const data=await response.json()
      setAccounts(data.apps)
      setAccountStatus('')
    } catch {
      if(!controller.signal.aborted) setAccountStatus('Connected accounts could not be refreshed.')
    }
  }
  const matchingAccounts=accounts.filter(name=>name.toLowerCase().includes(connectorQuery.trim().toLowerCase()))
  const router=useRouter()
  function skillList(close:()=>void) {
    const query=skillQuery.trim().toLowerCase()
    const matches=(skill:Skill)=>(skill.name+' '+skill.instruction).toLowerCase().includes(query)
    const official=[...preinstalled,...studioSkills,...employees].filter(matches), mine=personal.filter(matches)
    function row(skill:Skill) {
      return <button className="regie-skill-row" key={skill.id} onClick={()=>{close();insertSkill(skill)}}>
        <i><VideoIcon name="auto"/></i><span><strong>{skill.name}</strong><small>{skill.instruction}</small></span>
      </button>
    }
    return <>
      <ToolSearch label="Search skills" value={skillQuery} change={setSkillQuery}/>
      <div className="regie-skill-results">
        {official.length>0 && <section><h3><VideoIcon name="auto"/>Esquisse skills</h3>{official.map(row)}</section>}
        {!official.length && !mine.length && <p className="regie-tool-empty"><Label text="No matching skills"/></p>}
        <section><h3><VideoIcon name="folder"/><Label text="My skills"/></h3>{mine.map(row)}
          <button className="regie-skill-row" onClick={()=>{close();createSkill()}}><i><VideoIcon name="plus"/></i><strong><Label text="Create new skill"/></strong></button>
        </section>
      </div>
    </>
  }
  function selectProject(value:string) {
    chooseProject(value)
  }
  return <>
    <div className="regie-tools" role="group" aria-label="Régie tools">
      <ToolMenu title={ui("Project")} label={project || 'No project'} icon="folder" variant="project">{close=><>
        <div className="regie-project-choices">{['',...projects].map(value=><button key={value} type="button" aria-pressed={project===value}
          onClick={()=>{selectProject(value);close()}}><VideoIcon name="folder"/><span>{value || 'No project'}</span></button>)}</div>
        <button className="regie-tool-footer" onClick={()=>{close();createProject()}}><VideoIcon name="plus"/>{ui("New project")}</button>
      </>}</ToolMenu>
      <ToolMenu title={ui("Skills")} label="Skills" icon="auto" variant="skills" onOpen={()=>setSkillQuery('')}>{skillList}</ToolMenu>
      <ToolMenu title={ui("Connectors")} label="Connectors" icon="workflow" variant="connectors" onOpen={refreshConnectors}>{close=><>
        <ToolSearch label="Search connectors" value={connectorQuery} change={setConnectorQuery}/>
        {accountStatus || !matchingAccounts.length ? <p className="regie-tool-empty">{accountStatus || (connectorQuery.trim()?'No matching connected connectors':'No connected connectors')}</p> :
          matchingAccounts.map(name=><button key={name} onClick={()=>{close();router.push('/agent?view=connectors&tab=my',{scroll:false})}}><VideoIcon name="check"/>{name}</button>)}
        <button className="regie-tool-footer" onClick={()=>{close();router.push('/agent?view=connectors',{scroll:false})}}><VideoIcon name="grid"/>{ui("Manage connectors")}</button>
      </>}</ToolMenu>
    </div>
  </>
}
