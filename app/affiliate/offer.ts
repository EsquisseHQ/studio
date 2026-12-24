// Proposed programme rules. All money in the simulator is integer USD cents.
export const tiers = [
  {name:'Bronze',rate:50,months:24,threshold:0},
  {name:'Silver',rate:60,months:36,threshold:10},
  {name:'Gold',rate:70,months:48,threshold:100}
] as const
export const qualification = 1000
export const partner='lumen'
export const referralPath='/r/'+partner
export const referralLink='https://esquisse.ai'+referralPath
export const minimumPayout = 2000
export const tierFor = (qualified:number)=>qualified>=tiers[2].threshold?tiers[2]:qualified>=tiers[1].threshold?tiers[1]:tiers[0]
export type Tier=ReturnType<typeof tierFor>
export const usd=(cents:number)=> (cents===0?0:cents/100).toLocaleString('en-US',{style:'currency',currency:'USD'})
export const shortUSD=(cents:number)=> (cents/100).toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0})
export const sum=(values:number[])=>values.reduce((a,b)=>a+b,0)

export type Statement = {
  revenue:number; refunds:number; provider:number; payments:number; infrastructure:number; support:number
}

export function settle(input:Statement,rate:number){
  const costs=input.provider+input.payments+input.infrastructure+input.support
  const profit=input.revenue-input.refunds-costs
  const eligible=Math.max(0,profit)
  const commission=Math.round(eligible*rate/100)
  return {...input,costs,profit,eligible,commission,retained:profit-commission}
}

// A tier is unlocked after the qualifying referral. Existing rates never change.
export function expiry(end:number,promotionMonth:number,next:Tier){
  return end>promotionMonth?promotionMonth+next.months:end
}

export function projection(perMonth:number,profitCents:number){
  let qualified=0,monthly=0,total=0
  return Array.from({length:12},()=>{
    for(let i=0;i<perMonth;i++){
      monthly+=Math.round(profitCents*tierFor(qualified).rate/100)
      qualified++
    }
    total+=monthly
    return total
  })
}
