import { PendingList, WipBadge } from './pending-menu'
import { agentTools } from '../lib/agent-tools'
import { languageModels } from '../lib/language-models'

export function AgentMenu() {
  return <>
    <div className="image-modes agent-mode">
      <a href="/agent">
        <strong>Régie <WipBadge /></strong>
      </a>
    </div>
    <div className="image-menu-columns">
      <section aria-labelledby="agent-tools-title">
        <h2 id="agent-tools-title">Tools</h2>
        <PendingList names={agentTools.map(item => item.name)} />
      </section>
      <section aria-labelledby="agent-models-title">
        <h2 id="agent-models-title">Models</h2>
        <PendingList names={languageModels.map(item => item.name)} />
      </section>
    </div>
  </>
}
