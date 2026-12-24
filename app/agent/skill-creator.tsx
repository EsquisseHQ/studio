'use client'
import { useCopy } from '../i18n'

import { useState } from 'react'
import { VideoIcon } from '../video/video-media'
import { RegieMark } from './regie-mark'
import { preinstalled, studioSkills, type Skill } from './skill-library'
import { importSkill, SkillImportError } from './skill-import'

export type Creation='skill'|'employee'|'upload'

export function SkillCreator({kind,personal,cancel,save}:{
  kind:Creation; personal:Skill[]; cancel:()=>void; save:(skill:Skill)=>boolean
}) {
  const ui=useCopy()
  const employee=kind==='employee'
  const upload=kind==='upload'
  const label=employee?'Employee':'Skill'
  const action=upload?'Upload a skill':'Create '+kind
  const [name,setName]=useState('')
  const [instruction,setInstruction]=useState('')
  const [selected,setSelected]=useState<string[]>([])
  const [filename,setFilename]=useState('')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const choices=[...personal.filter(skill=>!skill.employee),...preinstalled,...studioSkills]
  const duplicate=personal.some(skill=>skill.name.toLowerCase()===name.trim().toLowerCase())
  const ready=!busy && !duplicate && name.trim() && instruction.trim()
  async function load(file:File) {
    setBusy(true)
    setError('')
    try {
      const draft=await importSkill(file)
      setName(draft.name)
      setInstruction(draft.instruction)
      setFilename(file.name)
    } catch(err) {
      setError(err instanceof SkillImportError ? err.message : 'Cannot read this file. Check the archive or choose a UTF-8 Markdown file.')
    } finally { setBusy(false) }
  }
  return <div className="pg-center"><div className="pg-compose-wrap sk-builder">
    <div className="pg-welcome"><RegieMark/><h1>{upload?ui("Import a skill"):employee?ui("Who do you need on your team?"):ui("What should this skill do?")}</h1></div>
    <form className="pg-composer" onSubmit={event=>{
      event.preventDefault()
      if(!ready) return
      const extra=choices.filter(skill=>selected.includes(skill.id)).map(skill=>skill.name+'\n'+skill.instruction)
      const text=[instruction.trim(),...extra].join('\n\n')
      setBusy(true)
      if(!save({id:crypto.randomUUID(),name:name.trim(),instruction:text,employee,categories:['Personal']})) {
        setBusy(false)
        setError(ui("Could not save to this browser. Check site storage and try again."))
      }
    }}>
      {upload && <label className="sk-file">
        <VideoIcon name="upload"/><span>{filename || 'Choose a .skill, .zip or Markdown file'}</span>
        <input aria-label={ui("Upload a skill")} type="file" accept=".zip,.skill,.md" disabled={busy} onChange={event=>{
          const file=event.target.files?.[0]
          event.target.value=''
          if(file) void load(file)
        }}/>
      </label>}
      {(!upload || filename) && <>
        <input className="sk-name" aria-label={label+' name'} placeholder={label+' name'} autoFocus={!upload}
          maxLength={80} required value={name} onChange={event=>setName(event.target.value)}/>
        <textarea aria-label={label+' instructions'} rows={upload?6:3} required value={instruction}
          placeholder={employee?ui("Describe their role, context and how they should work…"):ui("Describe the steps and the result you want each time…")}
          onChange={event=>setInstruction(event.target.value)}/>
        {employee && <details><summary>{ui("Include skills")}{selected.length?' · '+selected.length:''}</summary>
          <div>{choices.map(skill=><label key={skill.id}><input type="checkbox" checked={selected.includes(skill.id)}
            onChange={event=>setSelected(event.target.checked?[...selected,skill.id]:selected.filter(id=>id!==skill.id))}/>{skill.name}</label>)}</div>
        </details>}
      </>}
      {(duplicate || error) && <p role="alert">{duplicate?ui("You already have an item with this name."):error}</p>}
      <footer>
        <button type="button" className="sk-chip" aria-label={ui("Cancel creation")} title={ui("Return to chat")} onClick={cancel}>
          <VideoIcon name={employee?'agent':upload?'upload':'auto'}/>{action}<VideoIcon name="close"/>
        </button>
        <button type="submit" className="sk-save" disabled={!ready}>{ui("Save")} {label.toLowerCase()}</button>
      </footer>
    </form>
    <p>{upload?ui("Only the instructions are imported. Review them before saving. "):''}{ui("Saved in My skills on this browser.")}</p>
  </div></div>
}
