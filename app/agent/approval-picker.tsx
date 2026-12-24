'use client'
import { useCopy } from '../i18n'

import { useId, useRef } from 'react'
import { VideoIcon } from '../video/video-media'

const modes = {
  'Ask first': {label:'Ask for approval', icon:'approval', description:'Ask before changing external files or using the internet.'},
  'Auto-approve': {label:'Approve on my behalf', icon:'auto', description:'Approve routine actions automatically. Ask before potentially risky actions.'},
  'Full access': {label:'Full access', icon:'shield', description:'Allow file and internet actions without asking for approval.'}
} as const
export type Approval = keyof typeof modes

export function ApprovalPicker({value,change}:{value:Approval; change:(value:Approval)=>void}) {
  const ui=useCopy()
  const id=useId()
  const trigger=useRef<HTMLButtonElement>(null)
  return <>
    <button ref={trigger} className="regie-picker regie-approval-trigger" type="button" title={ui("Action approval")}
      aria-label={'Action approval: '+value} aria-haspopup="dialog" popoverTarget={id}>
      <VideoIcon name={modes[value].icon}/>{value}
    </button>
    <div id={id} role="dialog" aria-label={ui("Action approval")} className="regie-approval-panel" popover="auto"
      onToggle={event=>{if(event.newState==='open') event.currentTarget.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus({preventScroll:true})}}>
      <header>{ui("How should Régie approve actions?")}</header>
      {(Object.keys(modes) as Approval[]).map(mode=>{
        const {label,icon,description}=modes[mode]
        return <button key={mode} type="button" aria-pressed={value===mode} data-full={mode==='Full access'}
          popoverTarget={id} popoverTargetAction="hide" onClick={()=>{change(mode); trigger.current?.focus()}}>
          <VideoIcon name={icon}/>
          <span><strong>{label}</strong><small>{description}</small></span>
          {value===mode && <VideoIcon name="check"/>}
        </button>
      })}
    </div>
  </>
}
