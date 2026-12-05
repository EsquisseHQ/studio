'use client'

import { VideoIcon } from '../video/video-media'

type SidebarChat = {id:string; title:string; project?:string}

export function RegieSidebar({compact, projects, chats, active, view, openView, createProject, openChat, newChat}: {
  compact:boolean; projects:string[]; chats:SidebarChat[]; active:string
  openChat:(id:string)=>void; newChat:(project?:string)=>void
  view:'projects'|'skills'|'connectors'|'memory'|undefined; openView:(view:'projects'|'skills'|'connectors'|'memory')=>void; createProject:()=>void
}) {
  function chatRow(chat:SidebarChat) {
    return <button className="pg-entry" key={chat.id} aria-current={chat.id===active?'page':undefined} title={chat.title} onClick={()=>openChat(chat.id)}>
      <VideoIcon name="chatBubble"/><span>{chat.title}</span>
    </button>
  }
  return <>
    <button aria-label="New chat" title="New chat" onClick={()=>newChat()}><VideoIcon name="plus"/><span>New chat</span></button>
    <button aria-label="Projects" title="Projects" aria-pressed={view==='projects'} onClick={()=>openView('projects')}><VideoIcon name="folder"/><span>Projects</span></button>
    <button aria-label="Skills" title="Skills" aria-pressed={view==='skills'} onClick={()=>openView('skills')}><VideoIcon name="auto"/><span>Skills</span></button>
    <button aria-label="Connectors" title="Connectors" aria-pressed={view==='connectors'} onClick={()=>openView('connectors')}><VideoIcon name="workflow"/><span>Connectors</span></button>
    <div id="pg-library" className="regie-lists" hidden={compact}>
      <details><summary><VideoIcon name="folder"/><span>Projects</span><VideoIcon name="arrow"/></summary>
        {projects.length===0 && <button className="pg-entry" onClick={createProject}><VideoIcon name="folderPlus"/>Create a project</button>}
        {projects.map(project=><details key={project} className="regie-project-list"><summary><VideoIcon name="folder"/><span>{project}</span><VideoIcon name="arrow"/></summary>
          {chats.filter(chat=>chat.project===project).map(chatRow)}
          <button className="pg-entry" onClick={()=>newChat(project)}><VideoIcon name="plus"/>New chat in project</button>
        </details>)}
      </details>
      <details><summary><VideoIcon name="chatBubble"/><span>Chats</span><VideoIcon name="arrow"/></summary>
        {chats.length ? chats.map(chatRow) : <small>No chats yet</small>}
      </details>
    </div>
    <button className="regie-memory" title="Memory" aria-label="Memory" aria-pressed={view==='memory'} onClick={()=>openView('memory')}>
      <VideoIcon name="memory"/><span>Memory</span>
    </button>
  </>
}
