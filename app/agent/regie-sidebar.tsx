'use client'
import { useCopy } from '../i18n'

import { VideoIcon } from '../video/video-media'
import { PlaygroundLibrary, type ProjectActions } from '../models/playground-library'
import { AccountIcon } from '../account-icon'
import type { ChatTarget } from './chat-actions'

type SidebarChat = ChatTarget & {project?:string}
export type Directory = 'projects'|'skills'|'plugins'|'connectors'|'memory'

export function RegieSidebar({compact, projects, sampleProject, chats, active, view, openView, createProject, openChat, newChat, moveChat,actions,settings}: {
  actions:ProjectActions; settings:()=>void
  compact:boolean; projects:string[]; sampleProject?:string; chats:SidebarChat[]; active:string
  openChat:(id:string)=>void; newChat:(project?:string)=>void; moveChat:(id:string,project?:string)=>void
  view:Directory|undefined; openView:(view:Directory)=>void; createProject:()=>void
}) {
  const ui=useCopy()
  const browse=()=>openView('projects')
  return <>
    {compact && <button aria-label={ui("All projects")} title={ui("All projects")} aria-pressed={view==='projects'} onClick={browse}><VideoIcon name="folder"/></button>}
    <button aria-label={ui("Skills")} title={ui("Skills")} aria-pressed={view==='skills'} onClick={()=>openView('skills')}><VideoIcon name="auto"/><span>{ui("Skills")}</span></button>
    <button aria-label={ui("Plugins")} title={ui("Plugins")} aria-pressed={view==='plugins'} onClick={()=>openView('plugins')}><VideoIcon name="puzzle"/><span>{ui("Plugins")}</span></button>
    <button aria-label={ui("Connectors")} title={ui("Connectors")} aria-pressed={view==='connectors'} onClick={()=>openView('connectors')}><VideoIcon name="workflow"/><span>{ui("Connectors")}</span></button>
    <div id="pg-library" hidden={compact}>
      <PlaygroundLibrary active={active} open={openChat} move={moveChat} onNew={()=>newChat()}
        projects={{...actions,names:projects,create:createProject,browse,newChat,sampleProject}}
        discussions={chats.map(({project,...chat})=>({...chat,folderId:project && projects.includes(project)?project:undefined}))}/>
    </div>
    <button className="rg-settings-button" aria-label={ui("Settings")} title="Régie settings" aria-haspopup="dialog" onClick={settings}>
      <AccountIcon name="settings"/><span>{ui("Settings")}</span>
    </button>
  </>
}
