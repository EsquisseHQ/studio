'use client'

import { useState, type ReactNode } from 'react'
import { AgentPrompt } from './agent-prompt'
import { Icon } from './api-icon'

export function Dashboard({children}:{children:ReactNode}) {
  const [agent,setAgent] = useState(false)
  return <div className="api-dashboard">
    <div className="api-audience" role="group" aria-label="Integration mode">
      <button aria-pressed={!agent} onClick={()=>setAgent(false)}>For human</button>
      <button aria-pressed={agent} onClick={()=>setAgent(true)}>For agent</button>
    </div>
    <div className="api-page-title"><h1>Studio <span>API</span></h1>
      <a className="api-create" href="/more/api?view=keys&create=1"><Icon name="keys"/>Create API key</a>
    </div>
    {agent ? <AgentPrompt numbered={false}/> :
      <section className="api-first-call">
        <div><h2>Make your first request</h2>
          <p>Generate an image with the free Esquisse simulator.</p>
          <a href="/more/api?view=docs"><Icon name="docs"/>Get started</a>
        </div>
        <div className="api-sample">
          <code><b>POST</b> /v1/images/generations</code>
          <code>{'{'}<br/>&nbsp; "model": <span>"esquisse-demo"</span>,<br/>&nbsp; "prompt": <span>"Amber glass in morning light"</span><br/>{'}'}</code>
        </div>
      </section>}
    {children}
  </div>
}
