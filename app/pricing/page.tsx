import { Label } from '../i18n'
import { Money, DisplayUnit } from '../display-currency'
import { managedFee } from '../../lib/usage-pricing'
import { Navigation } from '../navigation'
import { nanoRoutes } from '../../lib/nano-routes'
import { apiMarkupCents } from '../../lib/api-store'
import { ModelPrices } from './model-prices'

export const metadata = {title:'Pricing · Esquisse'}

function PriceBreakdown() {
  const cost = nanoRoutes['nano-rendergrid'].standardCents
  return <section className="quote-example"><div><small><Label text="Nano Banana Pro · 1K · 1:1 ·"/> <DisplayUnit/></small>
    <h2><Label text="One square image"/></h2>
    <p><Label text="Studio pricing through Rendergrid."/></p>
    <a className="quiet-link" href="/image?model=nano-rendergrid"><Label text="Open Nano Banana Pro in Image Studio"/></a></div>
    <dl><div><dt><Label text="Provider cost"/></dt><dd><Money cents={cost}/></dd></div>
      <div><dt>Esquisse collects</dt><dd><Money cents={managedFee(cost)}/></dd></div>
      <div className="total"><dt><Label text="You pay before tax"/></dt><dd><Money cents={cost+managedFee(cost)}/></dd></div></dl>
  </section>
}

function NanoPricing() {
  return <section className="table-box"><table>
    <caption><Label text="Nano Banana Pro · model by Google ·"/> <DisplayUnit/> <Label text="per image"/></caption>
    <thead><tr><th><Label text="Supplier"/></th><th><Label text="1K / 2K output"/></th><th><Label text="4K output"/></th><th><Label text="Esquisse fee · 1K–2K / 4K"/></th></tr></thead>
    <tbody>{Object.values(nanoRoutes).map(route => <tr key={route.supplier}>
      <th scope="row"><a href={route.source}>{route.supplier}</a></th>
      <td><Money cents={route.standardCents}/></td><td><Money cents={route.fourKCents}/></td>
      <td><Money cents={managedFee(route.standardCents)}/> / <Money cents={managedFee(route.fourKCents)}/></td>
    </tr>)}</tbody></table>
    <p className="studio-note"><Label text="GetVibe White prices are estimates in USD. Rendergrid charges a fixed price per image. Google Cloud bills input, text and thinking tokens in addition to the image output shown. The supplier account pays for studio pilot generations."/></p>
    <p className="studio-note"><Label text="Developer API via Rendergrid · Total"/> <Money cents={nanoRoutes['nano-rendergrid'].standardCents + managedFee(nanoRoutes['nano-rendergrid'].standardCents,apiMarkupCents())}/> <Label text="at 1K/2K or"/> <Money cents={nanoRoutes['nano-rendergrid'].fourKCents + managedFee(nanoRoutes['nano-rendergrid'].fourKCents,apiMarkupCents())}/> <Label text="at 4K, before tax."/></p>
  </section>
}

export default async function Pricing({searchParams}: {searchParams: Promise<{view?: string; channel?:string}>}) {
  const {view,channel} = await searchParams
  if (view === 'breakdown') return <><Navigation/><main className="workspace directory">
    <div className="page-head"><h1><Label text="Price Breakdown"/></h1></div>
    <PriceBreakdown /><NanoPricing />
  </main></>
  return <><Navigation/><main className="workspace directory pc-page">
    <ModelPrices channel={channel === 'api' ? 'api' : 'studio'} tools={view==='compare' || view==='cheapest'}/>
  </main></>
}
