'use client'

import { useState } from 'react'
import { catalogModels } from '../../lib/language-models'
import { reasoningFor, type Effort } from '../../lib/reasoning'
import { ChatDialog } from '../models/playground-dialogs'
import { AccountIcon } from '../account-icon'
import type { Approval } from './approval-picker'
import './regie-settings.css'
import { RoutingChoice } from './auto-routing'
import { priorities, type Priority } from '../../lib/regie-routing'

const storageKey='esquisse.regie.settings.v1'
const approvals:Approval[]=['Ask first','Auto-approve','Full access']
export type ProjectOptions={name:string; model:string; pinned:boolean}
export type Preferences={
  model:string; effort?:Effort; approval:Approval; enterToSend:boolean; projects:ProjectOptions[]; routing:Priority
}
export const initialPreferences:Preferences={model:'',approval:'Ask first',enterToSend:true,projects:[],routing:'manual'}

function validModel(value:unknown):string {
  return value==='auto' || catalogModels.some(model=>model.id===value) ? String(value) : ''
}

export function readPreferences():Preferences {
  try {
    const saved=JSON.parse(localStorage.getItem(storageKey) || '{}')
    const model=validModel(saved.model)
    const levels=reasoningFor(model || 'auto','')?.levels
    return {
      model, effort:levels?.includes(saved.effort)?saved.effort:undefined,
      approval:approvals.includes(saved.approval)?saved.approval:'Ask first',
      enterToSend:saved.enterToSend!==false,
      routing:Object.hasOwn(priorities,saved.routing)?saved.routing:'manual',
      projects:Array.isArray(saved.projects)?saved.projects.flatMap((item:ProjectOptions)=>
        typeof item?.name==='string'?[{name:item.name,model:validModel(item.model),pinned:item.pinned===true}]:[]):[]
    }
  } catch {return initialPreferences}
}

export function storePreferences(value:Preferences) {
  localStorage.setItem(storageKey,JSON.stringify(value))
}

function ModelChoice({model,change,inherit}:{model:string; change:(id:string)=>void; inherit:string}) {
  return <label>Default model
    <select value={model} onChange={event=>change(event.target.value)}>
      <option value="">{inherit}</option>
      <option value="auto">Automatic</option>
      {catalogModels.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}
    </select>
  </label>
}

export function RegieSettings({value,save,close}:{value:Preferences;save:(next:Preferences)=>boolean;close:()=>void}) {
  const [draft,setDraft]=useState(value)
  const [error,setError]=useState(false)
  const profile=reasoningFor(draft.model || 'auto','')
  return <ChatDialog title="Régie settings" close={close}>
    <form className="rg-settings" onSubmit={event=>{
      event.preventDefault()
      if(save(draft)) close()
      else setError(true)
    }}>
      <h3><AccountIcon name="sparkle"/>New chats</h3>
      <ModelChoice model={draft.model} inherit="Last used model" change={model=>setDraft({...draft,model,effort:undefined})}/>
      {profile && <label>Reasoning effort
        <select value={draft.effort || ''} onChange={event=>setDraft({...draft,effort:(event.target.value || undefined) as Effort|undefined})}>
          <option value="">Model default</option>
          {profile.levels.map(level=><option key={level}>{level}</option>)}
        </select>
      </label>}
      <label>Action approval
        <select value={draft.approval} onChange={event=>setDraft({...draft,approval:event.target.value as Approval})}>
          {approvals.map(mode=><option key={mode}>{mode}</option>)}
        </select>
      </label>
      <p>These defaults apply to new chat previews on this device. Existing chats keep their settings.</p>
      <h3><AccountIcon name="sparkle"/>Automatic routing</h3>
      <RoutingChoice priority={draft.routing} change={routing=>setDraft({...draft,routing})}/>
      <p>Preview a route from your <a href="/more/api?view=providers" target="_blank" rel="noopener">connected providers</a>. Quality favors resolution or model benchmark scores. Availability favors the most recent successful balance check.</p>
      <h3><AccountIcon name="device"/>Composer</h3>
      <label>Send with Enter
        <input type="checkbox" role="switch" checked={draft.enterToSend} onChange={event=>setDraft({...draft,enterToSend:event.target.checked})}/>
      </label>
      <p>{draft.enterToSend?'Shift + Enter adds a new line.':'Ctrl + Enter or ⌘ + Enter sends a message.'}</p>
      {error && <p role="alert">Couldn’t save preferences on this device.</p>}
      <footer><button type="button" onClick={()=>setDraft({...initialPreferences,projects:draft.projects})}>Reset defaults</button>
        <button className="pg-solid">Save settings</button></footer>
    </form>
  </ChatDialog>
}

export type ProjectDialogState={name:string; action:'settings'|'delete'}
export function ProjectSettings({target,projects,sample,model,apply,close}:{
  target:ProjectDialogState;projects:string[];sample:boolean;model:string
  apply:(name:string,model:string)=>boolean;close:()=>void
}) {
  const [name,setName]=useState(target.name)
  const [selected,setSelected]=useState(model)
  const [error,setError]=useState(false)
  const deleting=target.action==='delete'
  const duplicate=projects.some(item=>item!==target.name && item.toLowerCase()===name.trim().toLowerCase())
  return <ChatDialog title={deleting?'Delete project':'Project settings'} close={close}>
    <form className="rg-settings" onSubmit={event=>{
      event.preventDefault()
      if(apply(name.trim(),selected)) close()
      else setError(true)
    }}>
      {deleting ? <p>Delete “{target.name}” from this device? Its chats will move to Chats and stay available in this session.</p> : <>
        <label>Project name<input value={name} disabled={sample} required maxLength={80} onChange={event=>setName(event.target.value)}/></label>
        {duplicate && <p role="alert">A project with this name already exists.</p>}
        <ModelChoice model={selected} inherit="Use Régie settings" change={setSelected}/>
        <p>{sample && 'Example projects keep their original names. '}The model applies to new chats started in this project.</p>
      </>}
      {error && <p role="alert">Couldn’t update the project. Check local storage and try again.</p>}
      <footer><button type="button" onClick={close}>Cancel</button>
        <button disabled={!name.trim() || duplicate} className={deleting?'rg-delete':'pg-solid'}>{deleting?'Delete project':'Save changes'}</button>
      </footer>
    </form>
  </ChatDialog>
}
