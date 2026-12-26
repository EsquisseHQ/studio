import { Label } from '../i18n'
import { agentTools } from '../../lib/agent-tools'
import { catalogModels } from '../../lib/language-models'
import { Navigation } from '../navigation'
import { Playground } from '../models/playground'

export const metadata = { title: 'Régie · Esquisse' }

export default async function AgentPage({searchParams}: {searchParams: Promise<{tool?: string; view?: string; tab?:string; create?:string; model?:string}>}) {
  const {tool,view,tab,create,model} = await searchParams
  if(model && catalogModels.some(item=>item.id===model)) return <><Navigation/><Playground regie initialMode="agent" initialModel={model}/></>
  if(create==='skill' || create==='employee' || create==='upload') return <><Navigation/><Playground regie initialMode="agent" create={create}/></>
  const entry = agentTools.find(item => item.id === tool)
  if (!entry || tool==='skills') return <><Navigation/><Playground regie view={view==='memory' || tool==='memory'?'memory':view==='projects'?'projects':view==='plugins' || tool==='plugins'?'plugins':view==='connectors' || tool==='connectors'?'connectors':view==='skills' || tool==='skills'?'skills':undefined} myCollection={tab==='my'} initialMode="agent"/></>
  return <><Navigation /><main className="workspace directory">
    <div className="page-head"><h1>{entry.name}</h1>
      <a className="quiet-link" href="/agent"><Label text="Open Régie"/></a>
    </div>
    <p className="mcp-status"><Label text="Planned"/></p>
    <p className="pricing-intro mcp-detail">{entry.detail}</p>
    <a className="quiet-link" href="https://github.com/EsquisseHQ/esquisse/discussions"><Label text="Discuss this with the community"/></a>
  </main></>
}
