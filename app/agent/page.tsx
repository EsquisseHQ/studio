import { agentTools } from '../../lib/agent-tools'
import { Navigation } from '../navigation'

export const metadata = { title: 'Agentic · Esquisse' }

export default async function AgentPage({searchParams}: {searchParams: Promise<{tool?: string}>}) {
  const {tool} = await searchParams
  const entry = agentTools.find(item => item.id === tool)
  return <><Navigation /><main className="workspace directory">
    <div className="page-head"><h1>{entry?.name ?? 'Agentic'}</h1>
      {entry && <a className="quiet-link" href="/agent">Agentic overview</a>}
    </div>
    <p className="mcp-status">Planned</p>
    <p className="pricing-intro mcp-detail">{entry?.detail ?? 'Give the agent a creative brief and choose which steps to run.'}</p>
    <a className="quiet-link" href="https://github.com/EsquisseHQ/studio/discussions">Discuss this with the community</a>
  </main></>
}
