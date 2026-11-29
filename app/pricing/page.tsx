import { Navigation } from '../navigation'
import { pricingCategories } from '../pricing-menu'
import { fluxPrice, fluxProviderCents, models, trialFeeCents } from '../../lib/catalog'
import { languageModels, playgroundUrl } from '../../lib/language-models'
import { money } from '../../lib/types'

export const metadata = {title:'Pricing · Esquisse'}
type Category = typeof pricingCategories[number]['id']

function PriceBreakdown() {
  return <section className="quote-example"><div><small>FLUX 1.1 [pro] · 1024 × 1024 · USD</small>
    <h2>One square image</h2>
    <p>Your BFL account pays the provider. Esquisse collects {money(0,'USD')} during the trial.</p>
    <a className="quiet-link" href="/image?model=flux">Open the quote in the studio</a></div>
    <dl><div><dt>Estimated provider cost</dt><dd>{fluxPrice}</dd></div>
      <div><dt>Esquisse collects</dt><dd>{money(0,'USD')}</dd></div>
      <div className="total"><dt>You pay before tax</dt><dd>{fluxPrice}</dd></div>
      <div><dt>Simulated studio fee</dt><dd>{money(trialFeeCents,'USD')}</dd></div>
      <div><dt>Example total with simulated fee</dt><dd>{money(fluxProviderCents + trialFeeCents,'USD')}</dd></div></dl>
  </section>
}

function CategoryPrices({category, cheapest}: {category:Category; cheapest:boolean}) {
  if (category === 'models') return <>
    <p className="pricing-intro">Live input and output token rates are pending. The playground previews requests locally.</p>
    <div className="table-box"><table><caption>Language models</caption>
      <thead><tr><th>Model</th><th>Provider</th><th>Token pricing</th></tr></thead>
      <tbody>{languageModels.map(model => <tr key={model.id}>
        <th scope="row"><a href={playgroundUrl(model.id)}>{model.name}</a></th><td>{model.provider}</td><td>Pending</td>
      </tr>)}</tbody></table></div>
  </>
  const entries = models.filter(model => model.medium === category)
  const liveRates = entries.filter(model => 'providerUsdCents' in model)
    .sort((a, b) => a.providerUsdCents - b.providerUsdCents)
  const listed = cheapest ? liveRates : entries
  return <>
    {cheapest && <p className="pricing-intro">{listed.length
      ? 'Published studio rates for a 1024 × 1024 image, lowest first.'
      : 'Live generation rates for this category are pending.'}</p>}
    {listed.length > 0 && <div className="table-box"><table><caption>Studio rates per {listed[0].unit}</caption>
      <thead><tr><th>Model or engine</th><th>Access</th><th>Provider cost</th><th>Esquisse collects</th><th>You pay before tax</th></tr></thead>
      <tbody>{listed.map(model => <tr key={model.id}>
        <th scope="row"><a href={model.href}>{model.name}</a></th><td>{model.mode}</td><td>{model.price}</td>
        <td>{money(0,model.id === 'flux' ? 'USD' : 'EUR')}</td><td>{model.price}</td>
      </tr>)}</tbody></table></div>}
    {cheapest && entries.filter(model => model.price === 'Free').map(model =>
      <p className="studio-note" key={model.id}>Free local option · <a href={model.href}>{model.name}</a> ({model.mode})</p>)}
  </>
}

export default async function Pricing({searchParams}: {searchParams: Promise<{category?: string; view?: string}>}) {
  const params = await searchParams
  const category = pricingCategories.find(entry => entry.id === params.category)?.id ?? 'image'
  const cheapest = params.view === 'cheapest'
  const breakdown = params.view === 'breakdown'
  return <><Navigation/><main className="workspace directory">
    <div className="page-head"><h1>{cheapest ? 'Cheapest Models' : breakdown ? 'Price Breakdown' : 'Studio Pricing'}</h1></div>
    {!breakdown && <nav className="section-tabs" aria-label="Pricing category">{pricingCategories.map(entry =>
      <a key={entry.id} aria-current={category === entry.id ? 'page' : undefined}
        href={'/pricing?category=' + entry.id + (cheapest ? '&view=cheapest' : '')}>{entry.name}</a>)}</nav>}
    {(breakdown || (!cheapest && category === 'image')) && <PriceBreakdown />}
    {!breakdown && <CategoryPrices category={category} cheapest={cheapest} />}
  </main></>
}
