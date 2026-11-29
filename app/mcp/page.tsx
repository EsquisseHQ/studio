import { Navigation } from '../navigation'
import { mcpClients, mcpGuides, mcpPlugins } from '../../lib/mcp-directory'

export const metadata = { title: 'MCP · Esquisse' }

export default async function McpPage({searchParams}: {searchParams: Promise<{client?:string; guide?:string; plugin?:string}>}) {
  const params = await searchParams
  const client = mcpClients.find(item => item.id === params.client)
  const plugin = mcpPlugins.find(item => item.id === params.plugin)
  const guide = mcpGuides.find(item => item.id === params.guide) || mcpGuides[0]
  const entry = client || plugin || guide
  const overview = entry.id === 'overview'
  return <><Navigation /><main className="workspace directory">
    <div className="page-head"><h1>{overview ? <><em>MCP</em> for agents</> : entry.name}</h1>
      {!overview && <a className="quiet-link" href="/mcp">MCP overview</a>}
    </div>
    {(client || plugin) && <p className="mcp-status">{plugin ? 'Plugin' : 'Integration'} · Planned</p>}
    <p className="pricing-intro mcp-detail">{entry.detail}</p>
    {entry.id === 'quick-start' ? <a className="primary-light" href="/image">Open Image Studio</a> :
      <a className="quiet-link" href="https://github.com/EsquisseHQ/studio/discussions">Suggest an agent tool</a>}
  </main></>
}
