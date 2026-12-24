'use client'
import { useCopy } from '../i18n'

import { useId, useRef, useState, type ReactNode } from 'react'
import { VideoIcon } from '../video/video-media'
import type { Effort } from '../../lib/reasoning'

const tasks = [
  ['Web Search', 'Search the web with both models', 'web'], ['Code', 'Generate websites and apps', 'code'],
  ['Text', 'Chat with both models', 'text'], ['Auto', 'Choose a task from your prompt', 'auto']
] as const
export type BattleTask = typeof tasks[number][0]
export type ChatMode = 'classic' | 'agent'
const modes = [['classic','Chat','Get a direct response'],['agent','Agent','Work through a task in steps']] as const
export const attachmentLimitMB = 15

export function resolveTask(selected:BattleTask, draft:string):BattleTask {
  if (selected !== 'Auto') return selected
  const prompt = draft.trim()
  if (/^(?:search the web|search online|cherche sur le web)\b/i.test(prompt)) return 'Web Search'
  if (/^(?:build|code|implement|develop)\b/i.test(prompt)) return 'Code'
  return 'Text'
}

function Menu({label,trigger,children,disabled,attachment=false}:{label:string;trigger:ReactNode;children:(close:()=>void)=>ReactNode;disabled?:boolean;attachment?:boolean}) {
  const id=useId()
  const anchor=useRef<HTMLButtonElement>(null)
  const menu=useRef<HTMLDivElement>(null)
  const [open,setOpen]=useState(false)
  return <>
    <button ref={anchor} type="button" aria-label={label} title={label} aria-expanded={open} popoverTarget={id} disabled={disabled}>{trigger}</button>
    <div id={id} ref={menu} className="bt-menu" popover="auto" aria-label={label} onToggle={e=>setOpen(e.newState==='open')} onBeforeToggle={e=>{
      if(e.newState!=='open' || !anchor.current) return
      const box=anchor.current.getBoundingClientRect()
      const style=e.currentTarget.style
      const above=attachment ? box.top>=80 : box.top>window.innerHeight-box.bottom
      style.left=Math.max(8,Math.min(box.left,window.innerWidth-268))+'px'
      style.top=above?'auto':(box.bottom+5)+'px'
      style.bottom=above?(window.innerHeight-box.top+5)+'px':'auto'
      style.maxHeight=(above?box.top-14:window.innerHeight-box.bottom-14)+'px'
    }}>{children(()=>menu.current?.hidePopover())}</div>
  </>
}

export function BattleMenus({task,onTask,mode,onMode,onUpload,disabled}:{task:BattleTask;onTask:(t:BattleTask)=>void;mode:ChatMode;onMode:(m:ChatMode)=>void;onUpload:()=>void;disabled:boolean}) {
  const ui=useCopy()
  const icon=tasks.find(([name])=>name===task)![2]
  return <>
    <Menu label="Add attachments" trigger={<VideoIcon name="plus"/>} attachment disabled={disabled}>{close=><button type="button" className="bt-add-files" onClick={()=>{close();onUpload()}}>
      <span><strong>{ui("Add files")}</strong><small>{ui("Up to")} {attachmentLimitMB} {ui("MB per file")}</small></span><VideoIcon name="paperclip"/></button>}</Menu>
    <Menu label="Change mode" trigger={<><VideoIcon name={mode==='agent'?'agent':'chatBubble'}/>{mode==='agent'?ui("Agent"):ui("Chat")}</>} disabled={disabled}>{close=>modes.map(([id,name,detail])=><button type="button" key={id} aria-pressed={id===mode} onClick={()=>{close();onMode(id)}}>
      <VideoIcon name={id==='agent'?'agent':'chatBubble'}/><span><strong>{name}</strong><small>{detail}</small></span></button>)}</Menu>
    <Menu label={'Task type: '+task} trigger={<><VideoIcon name={icon}/><span>{task==='Auto'?ui("Task"):task}</span></>} disabled={disabled}>{close=>tasks.map(([name,detail,symbol])=><button type="button" key={name} aria-pressed={task===name} onClick={()=>{close();onTask(name)}}>
      <VideoIcon name={symbol}/><span><strong>{name}</strong><small>{detail}</small></span></button>)}</Menu>
  </>
}

export function BattleEffort({levels,value,change,disabled}:{
  levels:Effort[];value?:Effort;change:(level?:Effort)=>void;disabled:boolean
}){
  const ui=useCopy()
  return <Menu label={'Reasoning effort: '+(value??'Auto')} disabled={disabled} trigger={<>
    <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
      {[4,7,10,13].map((h,i)=><rect key={h} x={1+i*3.8} y={14.5-h} rx="1" width="2.3" height={h}
        opacity={!value||value!=='Off'&&i<=Math.round(levels.indexOf(value)*3/(levels.length-1))?1:.28}/>)}
    </svg>{value??'Auto'}<i className="bt-caret"/>
  </>}>{close=><>
    <p className="bt-effort-title">{ui("Reasoning effort")}</p>
    <button type="button" aria-pressed={!value} onClick={()=>{change();close()}}>
      <span><strong>{ui("Auto")}</strong><small>{ui("Use each model’s default")}</small></span>
    </button>
    {levels.map(level=><button type="button" key={level} aria-pressed={value===level} onClick={()=>{change(level);close()}}>{level}</button>)}
    {!levels.length&&<p className="bt-effort-title">{ui("No shared settings available for this pair.")}</p>}
  </>}</Menu>
}

export const agentChallenges = {
  plan: 'Plan a one-week launch for a small app. Break the work into tasks, assign each to an agent, and show which tasks can run in parallel.',
  automate: 'Design an agent workflow that turns incoming support tickets into a daily digest. Include the trigger, tools, and how to handle a failed step.'
} as const

export function BattleShortcuts({onTask,onChallenge}:{onTask:(task:BattleTask)=>void;onChallenge:(prompt:string)=>void}) {
  const ui=useCopy()
  return <div className="pg-suggestions" role="group" aria-label={ui("Battle starters")}>
    <button onClick={()=>onTask('Code')}><VideoIcon name="website"/>{ui("Build a website")}</button>
    <button onClick={()=>onChallenge(agentChallenges.plan)}><VideoIcon name="milestones"/>{ui("Plan a mission")}</button>
    <button onClick={()=>onTask('Web Search')}><VideoIcon name="search"/>{ui("Search the Web")}</button>
    <button onClick={()=>onChallenge(agentChallenges.automate)}><VideoIcon name="workflow"/>{ui("Automate a task")}</button>
    <button onClick={()=>onTask('Text')}><VideoIcon name="chatBubble"/>{ui("Ask a question")}</button>
  </div>
}
