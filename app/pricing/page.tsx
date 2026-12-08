import { Navigation } from '../navigation'
import { pricingCategories } from '../pricing-menu'
import { languageModels, playgroundUrl } from '../../lib/language-models'
import { nanoFeeCents, nanoRoutes } from '../../lib/nano-routes'
import { falEndpoint, isFalModel } from '../../lib/fal-models'
import { apiMarkupCents } from '../../lib/api-store'
import { money } from '../../lib/types'
import { loadImageMarket } from '../../lib/image-market-server'
import { Comparison } from './comparison'
import { comparisonRows, offersChecked, pricingModels, tokenComparisonRows } from '../../lib/price-comparison'

export const metadata = {title:'Pricing · Esquisse'}
type Category = typeof pricingCategories[number]['id']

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

function CategoryPrices({category, cheapest}: {category:Category; cheapest:boolean}) {
  if (category === 'models') return <>
    <p className="pricing-intro">Live studio pricing is pending. <a className="quiet-link" href="/models">Estimate provider costs in Model Catalog</a>.</p>
    <div className="table-box"><table><caption>Language models</caption>
      <thead><tr><th>Model</th><th>Provider</th><th>Token pricing</th></tr></thead>
      <tbody>{languageModels.map(model => <tr key={model.id}>
        <th scope="row"><a href={playgroundUrl(model.id)}>{model.name}</a></th><td>{model.provider}</td><td>Pending</td>
      </tr>)}</tbody></table></div>
  </>
  const entries = pricingModels.filter(model => model.medium === category)
  const liveRates = entries.flatMap(model => 'providerUsdCents' in model && typeof model.providerUsdCents === 'number'
    ? [{model,cents:model.providerUsdCents}] : []).sort((a,b) => a.cents - b.cents).map(entry => entry.model)
  const listed = cheapest ? liveRates : entries
  return <>
    {cheapest && <p className="pricing-intro">{listed.length
      ? 'Published studio rates for a 1024 × 1024 image, lowest first.'
      : 'Live generation rates for this category are pending.'}</p>}
    {listed.length > 0 && <div className="table-box"><table><caption>Studio rates per {listed[0].unit}</caption>
      <thead><tr><th>Model or engine</th><th>Supplier</th><th>Access</th><th>Provider cost</th><th>Esquisse collects</th><th>You pay before tax</th></tr></thead>
      <tbody>{listed.map(model => <tr key={model.id}>
        <th scope="row"><a href={model.href}>{model.name}</a></th><td>{isFalModel(model.id) ? <a href={'https://fal.ai/models/' + falEndpoint(model.id,false)}>fal</a> : model.provider}</td><td>{model.mode}</td><td>{model.price}</td>
        <td>{money(0,model.price === 'Free' ? 'EUR' : 'USD')}</td><td>{model.price}</td>
      </tr>)}</tbody></table></div>}
    {cheapest && entries.filter(model => model.price === 'Free').map(model =>
      <p className="studio-note" key={model.id}>Free local option · <a href={model.href}>{model.name}</a> ({model.mode})</p>)}
  </>
}

export default async function Pricing({searchParams}: {searchParams: Promise<{category?: string; view?: string; channel?:string}>}) {
  const params = await searchParams
  const category = pricingCategories.find(entry => entry.id === params.category)?.id ?? 'image'
  const cheapest = params.view === 'cheapest'
  const breakdown = params.view === 'breakdown'
  if (!cheapest && !breakdown) {
    const channel = params.channel === 'api' ? 'api' : 'studio'
    const selected = params.view === 'all' || !params.category ? 'all' : category
    return <><Navigation/><main className="workspace directory">
      <div className="page-head"><h1>{selected==='all' ? 'All Model Prices' : pricingCategories.find(c=>c.id===selected)?.name+' Prices'}</h1></div>
      <Comparison rows={comparisonRows(channel,apiMarkupCents(),await loadImageMarket())} tokenModels={selected==='all' || selected==='models' ? tokenComparisonRows() : []} category={selected} channel={channel} checked={offersChecked}/>
    </main></>
  }
  return <><Navigation/><main className="workspace directory">
    <div className="page-head"><h1>{cheapest ? 'Cheapest Models' : 'Price Breakdown'}</h1></div>
    {!breakdown && <nav className="section-tabs" aria-label="Pricing category">
      {pricingCategories.map(entry =>
      <a key={entry.id} aria-current={category === entry.id ? 'page' : undefined}
        href={'/pricing?category=' + entry.id + (cheapest ? '&view=cheapest' : '')}>{entry.name}</a>)}</nav>}
    {breakdown && <><PriceBreakdown /><NanoPricing /></>}
    {!breakdown && <CategoryPrices category={category} cheapest={cheapest} />}
  </main></>
}
