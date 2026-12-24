'use client'
import { useCopy } from '../i18n'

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
  model:string; effort?:Effort; approval:Approval; enterToSend:boolean; projects:ProjectOptions[]; routing:Priority; providers:string[]
}
export const initialPreferences:Preferences={model:'',approval:'Ask first',enterToSend:true,projects:[],routing:'cost',providers:['Esquisse']}

function validModel(value:unknown):string {
  return value==='auto' || catalogModels.some(model=>model.id===value) ? String(value) : ''
}

export function readPreferences():Preferences {
  try {
    const saved=JSON.parse(localStorage.getItem(storageKey) || '{}')
    const model=validModel(saved.model)
    const providers=['Esquisse','OpenRouter'].filter(id=>Array.isArray(saved.providers) && saved.providers.includes(id))
    const levels=reasoningFor(model || 'auto','')?.levels
    return {
      model, effort:levels?.includes(saved.effort)?saved.effort:undefined,
      approval:approvals.includes(saved.approval)?saved.approval:'Ask first',
      enterToSend:saved.enterToSend!==false,
      routing:Object.hasOwn(priorities,saved.routing)?saved.routing:'cost',
      providers:providers.length?providers:['Esquisse'],
      projects:Array.isArray(saved.projects)?saved.projects.flatMap((item:ProjectOptions)=>
        typeof item?.name==='string'?[{name:item.name,model:validModel(item.model),pinned:item.pinned===true}]:[]):[]
    }
  } catch {return initialPreferences}
}

export function storePreferences(value:Preferences) {
  localStorage.setItem(storageKey,JSON.stringify(value))
}

function ModelChoice({model,change,inherit}:{model:string; change:(id:string)=>void; inherit:string}) {
  const ui=useCopy()
  return <label>{ui("Default model")}
    <select value={model} onChange={event=>change(event.target.value)}>
      <option value="">{inherit}</option>
      <option value="auto">{ui("Automatic")}</option>
      {catalogModels.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}
    </select>
  </label>
}

export function RegieSettings({value,save,close}:{value:Preferences;save:(next:Preferences)=>boolean;close:()=>void}) {
  const ui=useCopy()
  const [draft,setDraft]=useState(value)
  const [error,setError]=useState(false)
  const profile=reasoningFor(draft.model || 'auto','')
  return <ChatDialog title="Régie settings" close={close}>
    <form className="rg-settings" onSubmit={event=>{
      event.preventDefault()
      if(save(draft)) close()
      else setError(true)
    }}>
      <h3><AccountIcon name="sparkle"/>{ui("New chats")}</h3>
      <ModelChoice model={draft.model} inherit="Last used model" change={model=>setDraft({...draft,model,effort:undefined})}/>
      {profile && <label>{ui("Reasoning effort")}
        <select value={draft.effort || ''} onChange={event=>setDraft({...draft,effort:(event.target.value || undefined) as Effort|undefined})}>
          <option value="">{ui("Model default")}</option>
          {profile.levels.map(level=><option key={level}>{level}</option>)}
        </select>
      </label>}
      <label>{ui("Action approval")}
        <select value={draft.approval} onChange={event=>setDraft({...draft,approval:event.target.value as Approval})}>
          {approvals.map(mode=><option key={mode}>{mode}</option>)}
        </select>
      </label>
      <p>{ui("These defaults apply to new chat previews on this device. Existing chats keep their settings.")}</p>
      <h3><AccountIcon name="sparkle"/>{ui("Providers")}</h3>
      {['Esquisse','OpenRouter'].map(id=><label key={id}>{id}
        <input type="checkbox" checked={draft.providers.includes(id)}
          disabled={draft.providers.length===1 && draft.providers.includes(id)}
          onChange={event=>setDraft({...draft,providers:event.target.checked
            ?[...draft.providers,id]:draft.providers.filter(item=>item!==id)})}/>
      </label>)}
      {draft.providers.length>1 && <RoutingChoice priority={draft.routing} change={routing=>setDraft({...draft,routing})}/>}
      <p><a href="/more/api?view=providers" target="_blank" rel="noopener">{ui("Connect provider")}</a></p>
      <h3><AccountIcon name="device"/>{ui("Composer")}</h3>
      <label>{ui("Send with Enter")}
        <input type="checkbox" role="switch" checked={draft.enterToSend} onChange={event=>setDraft({...draft,enterToSend:event.target.checked})}/>
      </label>
      <p>{draft.enterToSend?ui("Shift + Enter adds a new line."):ui("Ctrl + Enter or ⌘ + Enter sends a message.")}</p>
      {error && <p role="alert">{ui("Couldn’t save preferences on this device.")}</p>}
      <footer><button type="button" onClick={()=>setDraft({...initialPreferences,projects:draft.projects})}>{ui("Reset defaults")}</button>
        <button className="pg-solid">{ui("Save settings")}</button></footer>
    </form>
  </ChatDialog>
}

export type ProjectDialogState={name:string; action:'settings'|'delete'}
export function ProjectSettings({target,projects,sample,model,apply,close}:{
  target:ProjectDialogState;projects:string[];sample:boolean;model:string
  apply:(name:string,model:string)=>boolean;close:()=>void
}) {
  const ui=useCopy()
  const [name,setName]=useState(target.name)
  const [selected,setSelected]=useState(model)
  const [error,setError]=useState(false)
  const deleting=target.action==='delete'
  const duplicate=projects.some(item=>item!==target.name && item.toLowerCase()===name.trim().toLowerCase())
  return <ChatDialog title={deleting?ui("Delete project"):ui("Project settings")} close={close}>
    <form className="rg-settings" onSubmit={event=>{
      event.preventDefault()
      if(apply(name.trim(),selected)) close()
      else setError(true)
    }}>
      {deleting ? <p>{ui("Delete “")}{target.name}{ui("” from this device? Its chats will move to Chats and stay available in this session.")}</p> : <>
        <label>{ui("Project name")}<input value={name} disabled={sample} required maxLength={80} onChange={event=>setName(event.target.value)}/></label>
        {duplicate && <p role="alert">{ui("A project with this name already exists.")}</p>}
        <ModelChoice model={selected} inherit="Use Régie settings" change={setSelected}/>
        <p>{sample && 'Example projects keep their original names. '}{ui("The model applies to new chats started in this project.")}</p>
      </>}
      {error && <p role="alert">{ui("Couldn’t update the project. Check local storage and try again.")}</p>}
      <footer><button type="button" onClick={close}>{ui("Cancel")}</button>
        <button disabled={!name.trim() || duplicate} className={deleting?'rg-delete':'pg-solid'}>{deleting?ui("Delete project"):ui("Save changes")}</button>
      </footer>
    </form>
  </ChatDialog>
}
