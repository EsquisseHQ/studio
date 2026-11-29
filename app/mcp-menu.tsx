import { guideLink, mcpClients, mcpGuides, mcpPlugins } from '../lib/mcp-directory'

export function McpMenu() {
  return <>
    <div className="image-modes mcp-clients">
      {mcpClients.map(client => <a key={client.id} href={'/mcp?client=' + client.id}>
        <span className="client-tile" aria-hidden="true"><i data-tone={client.tone}>{client.mark}</i></span>
        <strong>{client.name}</strong>
      </a>)}
    </div>
    <div className="image-menu-columns">
      <section aria-labelledby="mcp-guides-title"><h2 id="mcp-guides-title">Guides</h2>
        <div className="image-features">{mcpGuides.map(guide =>
          <a href={guideLink(guide.id)} key={guide.id}>{guide.name}</a>)}</div>
      </section>
      <section aria-labelledby="mcp-plugins-title"><h2 id="mcp-plugins-title">Plugins <small>Planned</small></h2>
        <div className="image-features">{mcpPlugins.map(plugin =>
          <a href={'/mcp?plugin=' + plugin.id} key={plugin.id}>{plugin.name}</a>)}</div>
      </section>
    </div>
  </>
}
