import { Label } from '../../i18n'
import { Navigation } from '../../navigation'
import { CatalogProvider, Explore } from './catalog-card'
import { loadCatalogPrices } from './catalog-prices'
import { ApiKeys } from './keys'
import { Providers } from './providers'
import { Analytics } from './analytics'
import { Billing } from './billing'
import { ApiShell } from './api-shell'
import { Dashboard } from './dashboard'
import { headers } from 'next/headers'
import { accountId } from '../../../lib/auth'
import { db } from '../../../lib/server'
import { apiBalance } from '../../../lib/api-store'
import { Icon } from './api-icon'
import { AgentPrompt } from './agent-prompt'
import { ModelExplorer } from './model-explorer'
import { ModelPrices } from '../../pricing/model-prices'
import './api.css'
import './dashboard.css'
import './catalog-card.css'

export const metadata = { title: 'Studio API · Esquisse' }

export default async function ApiPage({searchParams}: {searchParams: Promise<{view?:string;category?:string;create?:string}>}) {
  const {view,create} = await searchParams
  const active = view === 'keys' || view === 'providers' || view === 'docs' || view === 'explore' || view === 'pricing' || view === 'analytics' || view === 'billing' ? view : 'dashboard'
  const owner=await accountId(new Request('http://localhost',{headers:await headers()}))
  const balance=owner ? apiBalance(db(),owner) : null
  const rates = await loadCatalogPrices()
  return <><Navigation /><CatalogProvider value={rates}><ApiShell active={active} balance={balance}>
    <main className={'api-main' + (active === 'explore' ? ' model-explorer' : '')}>
      {active === 'dashboard' ? <Dashboard><Explore dashboard/></Dashboard> : active === 'pricing' ? <><div className="page-head"><h1><Label text="Pricing"/></h1></div>
          <ModelPrices channel="api" apiDashboard/></> :
        active === 'providers' ? <Providers/> :
        active === 'analytics' ? <Analytics today={new Date().toISOString().slice(0,10)}/> :
        active === 'billing' ? <Billing today={new Date().toISOString().slice(0,10)}/> :
        active === 'explore' ? <ModelExplorer/> : active === 'keys' ? <><ApiKeys initiallyOpen={create==='1'}/><Explore/></> :
        <div className="api-quick"><p className="quick-label"><Label text="Quick start"/></p>
          <h1><Label text="Connect your app to Esquisse"/></h1>
          <div className="quick-steps"><AgentPrompt/>
            <article className="quick-card"><header><span className="quick-step" aria-hidden="true">2</span>
              <div><h2><Label text="Create an API key"/></h2><p><Label text="Save your key as"/> <code>ESQUISSE_API_KEY</code>.</p></div>
              <a className="api-create" href="/more/api?view=keys&create=1"><Icon name="keys"/><Label text="Create API key"/></a>
            </header>
            <div className="quick-illustration" aria-hidden="true"><div className="quick-metal-key"><i/><b/><span/></div></div>
            </article>
          </div>
          <Explore/>
          <details className="quick-reference"><summary><Label text="API reference and cURL example"/></summary><div className="api-docs"><ApiGuide/></div></details>
        </div>}
    </main></ApiShell></CatalogProvider></>
}

function ApiGuide() {
  return <>
    <p><Label text="Create or edit an image with an Esquisse key. Use the free simulator to test your integration. Nano Banana Pro runs through Rendergrid in the local pilot with funded API credit."/></p>
    <h2><Label text="Generate an image"/></h2>
    <pre className="api-example">{`curl "$ESQUISSE_URL/v1/images/generations" \\
  -H "Authorization: Bearer $ESQUISSE_API_KEY" \\
  -H "Idempotency-Key: image-001" \\
  -H "Content-Type: application/json" \\
  -d '{"model":"esquisse-demo","prompt":"Amber glass in morning light"}'`}</pre>
    <p><Label text="Set ESQUISSE_URL to your studio origin. For a live image, use"/> <code>nano-banana-pro</code>. To edit, include <code>references</code> <Label text="with up to four objects containing a name and base64 image data (PNG, JPEG or WebP, up to 1024 px per side)."/></p>
    <p><Label text="The response includes an image URL and a receipt. Download the image using the same account’s Bearer key. Retry the original request with the same Idempotency-Key to recover its result. Each account can start 100 API requests per UTC day."/> <a href="/more/api?view=pricing"><Label text="See supplier costs and Esquisse fees."/></a></p>
    <div className="table-box"><table>
      <caption><Label text="Image studio endpoints"/></caption>
      <thead><tr><th><Label text="Request"/></th><th><Label text="Inputs"/></th></tr></thead>
      <tbody>
        <tr><td><code>POST /api/studio/quote</code></td><td><Label text="Image format and model"/></td></tr>
        <tr><td><code>POST /api/studio/generate</code></td><td><Label text="Accepted quote ID and prompt"/></td></tr>
        <tr><td><code>POST /api/studio/status</code></td><td><Label text="Quote ID"/></td></tr>
        <tr><td><code>GET /api/studio/image</code></td><td><Label text="Render ID in the"/> <code>id</code> <Label text="query parameter"/></td></tr>
        <tr><td><code>GET /api/studio/receipt</code></td><td><Label text="Render ID in the"/> <code>id</code> <Label text="query parameter"/></td></tr>
      </tbody>
    </table></div>
  </>
}
