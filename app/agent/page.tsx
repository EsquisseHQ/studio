import { agentTools } from '../../lib/agent-tools'
import { Navigation } from '../navigation'
import { Playground } from '../models/playground'

export const metadata = { title: 'Régie · Esquisse' }

export default async function AgentPage({searchParams}: {searchParams: Promise<{tool?: string; view?: string; tab?:string}>}) {
  const {tool,view,tab} = await searchParams
  const entry = agentTools.find(item => item.id === tool)
  if (!entry || tool==='skills') return <><Navigation/><Playground regie view={view==='memory' || tool==='memory'?'memory':view==='projects'?'projects':view==='connectors' || tool==='connectors'?'connectors':view==='skills' || tool==='skills'?'skills':undefined} myCollection={tab==='my'} initialMode="agent"/></>
  return <><Navigation /><main className="workspace directory">
    <div className="page-head"><h1>{entry.name}</h1>
      <a className="quiet-link" href="/agent">Open Régie</a>
    </div>
    <p className="mcp-status">Planned</p>
    <p className="pricing-intro mcp-detail">{entry.detail}</p>
    <a className="quiet-link" href="https://github.com/EsquisseHQ/studio/discussions">Discuss this with the community</a>
  </main></>
}
