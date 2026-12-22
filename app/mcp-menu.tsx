import Link from 'next/link'
import { clientLink, mcpClients } from '../lib/mcp-directory'
import { ClientIcon } from './mcp/client-icon'
import './mcp/clients.css'

export function McpMenu() {
  return <div className="image-modes mcp-clients">
    {mcpClients.map(client => <Link key={client.id} href={clientLink(client)} prefetch={false}>
      <span className="client-tile"><ClientIcon id={client.id}/></span>
      <strong>{client.name}</strong>
    </Link>)}
  </div>
}
