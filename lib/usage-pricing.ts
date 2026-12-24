// Managed image estimates use USD cents with two sub-cent decimals.
// The developer API reserves whole cents in its credit ledger.
export function managedFee(cost:number, apiFloor?:number) {
  if(cost<=0)return 0
  if(apiFloor!==undefined) return Math.max(apiFloor,Math.ceil(cost*35/100))
  return Math.round(cost*35)/100
}
export function managedPrice(cost:number) {
  return Math.round((cost+managedFee(cost))*100)/100
}
export const byokRate = 0.125
export const topUpAmounts = [10,25,50,100] as const
export const minimum = 5
export const maximum = 10000
