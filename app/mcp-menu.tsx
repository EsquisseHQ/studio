import { PendingCard, PendingList } from './pending-menu'
import { mcpClients, mcpGuides, mcpPlugins } from '../lib/mcp-directory'

export function McpMenu() {
  return <>
    <div className="image-modes mcp-clients">
      {mcpClients.map(client => <PendingCard key={client.id} name={client.name}>
        <span className="client-tile" aria-hidden="true"><i data-tone={client.tone}>{client.mark}</i></span>
      </PendingCard>)}
    </div>
    <div className="image-menu-columns">
      <section aria-labelledby="mcp-guides-title"><h2 id="mcp-guides-title">Guides</h2>
        <PendingList names={mcpGuides.map(item => item.name)} />
      </section>
      <section aria-labelledby="mcp-plugins-title"><h2 id="mcp-plugins-title">Plugins</h2>
        <PendingList names={mcpPlugins.map(item => item.name)} />
      </section>
    </div>
  </>
}
