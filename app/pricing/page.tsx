import { Navigation } from '../navigation'
import { nanoFeeCents, nanoRoutes } from '../../lib/nano-routes'
import { apiMarkupCents } from '../../lib/api-store'
import { money } from '../../lib/types'
import { ModelPrices } from './model-prices'

export const metadata = {title:'Pricing · Esquisse'}

function PriceBreakdown() {
  const cost = nanoRoutes['nano-rendergrid'].standardCents
  return <section className="quote-example"><div><small>Nano Banana Pro · 1K · 1:1 · USD</small>
    <h2>One square image</h2>
    <p>Studio pricing through Rendergrid.</p>
    <a className="quiet-link" href="/image?model=nano-rendergrid">Open Nano Banana Pro in Image Studio</a></div>
    <dl><div><dt>Provider cost</dt><dd>{money(cost,'USD')}</dd></div>
      <div><dt>Esquisse collects</dt><dd>{money(nanoFeeCents,'USD')}</dd></div>
      <div className="total"><dt>You pay before tax</dt><dd>{money(cost+nanoFeeCents,'USD')}</dd></div></dl>
  </section>
}

function NanoPricing() {
  return <section className="table-box"><table>
    <caption>Nano Banana Pro · model by Google · USD per image</caption>
    <thead><tr><th>Supplier</th><th>1K / 2K output</th><th>4K output</th><th>Esquisse markup</th></tr></thead>
    <tbody>{Object.values(nanoRoutes).map(route => <tr key={route.supplier}>
      <th scope="row"><a href={route.source}>{route.supplier}</a></th>
      <td>{money(route.standardCents,'USD')}</td><td>{money(route.fourKCents,'USD')}</td>
      <td>{money(nanoFeeCents,'USD')} (0%)</td>
    </tr>)}</tbody></table>
    <p className="studio-note">GetVibe White prices are estimates in USD. Rendergrid charges a fixed price per image. Google Cloud bills input, text and thinking tokens in addition to the image output shown. The supplier account pays for studio pilot generations.</p>
    <p className="studio-note">Developer API via Rendergrid · Esquisse fee {money(apiMarkupCents(),'USD')} per image · total {money(nanoRoutes['nano-rendergrid'].standardCents + apiMarkupCents(),'USD')} at 1K/2K or {money(nanoRoutes['nano-rendergrid'].fourKCents + apiMarkupCents(),'USD')} at 4K, before tax.</p>
  </section>
}

export default async function Pricing({searchParams}: {searchParams: Promise<{view?: string; channel?:string}>}) {
  const {view,channel} = await searchParams
  if (view === 'breakdown') return <><Navigation/><main className="workspace directory">
    <div className="page-head"><h1>Price Breakdown</h1></div>
    <PriceBreakdown /><NanoPricing />
  </main></>
  return <><Navigation/><main className="workspace directory pc-page">
    <ModelPrices channel={channel === 'api' ? 'api' : 'studio'} tools={view==='compare' || view==='cheapest'}/>
  </main></>
}
