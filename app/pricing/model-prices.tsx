import { apiMarkupCents } from '../../lib/api-store'
import { loadImageMarket } from '../../lib/image-market-server'
import { comparisonRows, offersChecked, tokenComparisonRows, type Channel } from '../../lib/price-comparison'
import { Comparison } from './comparison'
import { PriceTools } from './price-tools'
import { toolRates } from './tool-rates'
import { PricingConnections } from './pricing-connections'

export async function ModelPrices({channel,apiDashboard=false,tools=false}: {
  channel:Channel; apiDashboard?:boolean; tools?:boolean
}) {
  const rows = comparisonRows(channel,apiMarkupCents(),await loadImageMarket())
  const tokenModels = tokenComparisonRows()
  return <PricingConnections>{tools ? <PriceTools rates={toolRates(rows,tokenModels)} channel={channel}/> :
    <Comparison key={channel} rows={rows} tokenModels={tokenModels} channel={channel}
      checked={offersChecked} apiDashboard={apiDashboard}/>}</PricingConnections>
}
