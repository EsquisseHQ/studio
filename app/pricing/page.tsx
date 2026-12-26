import { Label } from '../i18n'
import { Money, DisplayUnit } from '../display-currency'
import { managedFee } from '../../lib/usage-pricing'
import { Navigation } from '../navigation'
import { defaultImageModel, museModel, museCost, museSupplier, studioImageModels, sampleCost } from '../../lib/studio-image-models'
import { ModelPrices } from './model-prices'

export const metadata = {title:'Pricing · Esquisse'}

function PriceBreakdown() {
  const {name,id,cents:cost} = defaultImageModel
  return <section className="quote-example"><div><small>{name} · 1K · 1:1 · <DisplayUnit/></small>
    <h2><Label text="One square image"/></h2>
    <p><Label text="Sample quote"/> · <Label text="Free demo"/></p>
    <a className="quiet-link" href={'/image?model='+id}><Label text="Create Image"/></a></div>
    <dl><div><dt><Label text="Provider cost"/></dt><dd><Money cents={cost}/></dd></div>
      <div><dt>Esquisse fee</dt><dd><Money cents={managedFee(cost)}/></dd></div>
      <div className="total"><dt><Label text="Total before tax"/></dt><dd><Money cents={cost+managedFee(cost)}/></dd></div></dl>
  </section>
}

function ImagePricing() {
  const sizes=['1K','2K','4K']
  return <section className="table-box"><table>
    <caption><DisplayUnit/> <Label text="per image"/></caption>
    <thead><tr><th><Label text="Model"/></th>{sizes.map(size=><th key={size}>{size}</th>)}</tr></thead>
    <tbody><tr><th scope="row"><a href={'/image?model='+museModel.id}>{museModel.name}</a> · {museSupplier}</th>
      <td><Money cents={museCost('1K')}/></td><td><Money cents={museCost('2K')}/></td><td>—</td></tr>
      {studioImageModels.map(({id,name})=><tr key={id}>
      <th scope="row"><a href={'/image?model='+id}>{name}</a> · <Label text="Free demo"/></th>
      {sizes.map(size=>{
        const cost=sampleCost(id,size)
        return <td key={size}><Money cents={cost+managedFee(cost)}/></td>
      })}
    </tr>)}</tbody></table>
  </section>
}

export default async function Pricing({searchParams}: {searchParams: Promise<{view?: string; channel?:string}>}) {
  const {view,channel} = await searchParams
  if (view === 'breakdown') return <><Navigation/><main className="workspace directory">
    <div className="page-head"><h1><Label text="Price Breakdown"/></h1></div>
    <PriceBreakdown /><ImagePricing />
  </main></>
  return <><Navigation/><main className="workspace directory pc-page">
    <ModelPrices channel={channel === 'api' ? 'api' : 'studio'} tools={view==='compare' || view==='cheapest'}/>
  </main></>
}
