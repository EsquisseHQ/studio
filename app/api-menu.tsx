import { useCopy } from './i18n'
import { Icon } from './more/api/api-icon'
import './api-menu.css'

const shortcuts = [
  ['dashboard', 'Dashboard', '/more/api'],
  ['card', 'Billing', '/more/api?view=billing'],
  ['keys', 'API Keys', '/more/api?view=keys'],
  ['pricing', 'Pricing', '/more/api?view=pricing'],
  ['analytics', 'Usage & Analytics', '/more/api?view=analytics'],
  ['status', 'Status', '/status'],
] as const

export function ApiMenu() {
  const ui=useCopy()
  return <div className="api-links">
    <h2>{ui("Build with")} <img src="/esquisse-logo.png" width="20" height="20" alt=""/> Esquisse API</h2>
    <div className="api-menu-cards">
      <a href="/more/api?view=explore">
        <span className="api-art api-art-grid" aria-hidden="true">
          {['openai','google','bytedance','flux','alibaba','gemini-color'].map(icon=>
            <span key={icon}><i style={{maskImage:'url(/model-creators/'+icon+'.svg)'}}/></span>)}
        </span>
        {ui("Explore models")}
      </a>
      <a href="/more/api?view=docs">
        <span className="api-art api-art-request" aria-hidden="true">
          <span className="api-art-dots"/><b>200 OK</b>
          <code><em>POST</em> /v1/images/generations</code>
          <code>model: <strong>"esquisse-bloom"</strong></code>
          <code>prompt: <strong>"Amber glass"</strong></code>
        </span>
        {ui("Quick start")}
      </a>
      <a href="/docs" target="_blank" rel="noopener">
        <span className="api-art api-art-docs" aria-hidden="true">
          <span><span className="api-art-dots"/>
            <code><strong>$</strong> curl -X POST</code>
            <i/><i/><i/><i/>
          </span>
        </span>
        {ui("Documentation")}
      </a>
    </div>
    <div className="api-menu-actions">
      {shortcuts.map(([icon,label,href])=><a key={href} href={href}><Icon name={icon}/>{ui(label)}</a>)}
    </div>
    <a className="api-menu-mcp" href="/mcp">
      <b>MCP</b><span>{ui("Use Esquisse in Claude, ChatGPT and Codex")}</span><strong>{ui("Connect")}</strong>
    </a>
  </div>
}
