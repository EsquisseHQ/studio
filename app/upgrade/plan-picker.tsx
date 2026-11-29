'use client'

import { useRef, useState } from 'react'

const plans = [
  {name:'Free', audience:'Explore the studio at your own pace.', monthly:0, annual:0,
    features:['Local image simulator', 'Video and audio studies', 'Model playground preview']},
  {name:'Creator', audience:'A workspace for independent creators.', monthly:15, annual:144,
    features:['Everything in Free', 'Project folders', 'Reusable creative presets']},
  {name:'Team', audience:'A shared workspace for production teams.', monthly:30, annual:288,
    features:['Everything in Creator', 'Shared project library', 'Workspace roles']}
] as const
type Plan = typeof plans[number]

export function PlanPicker() {
  const [annual, setAnnual] = useState(false)
  const [selection, setSelection] = useState<Plan>(plans[1])
  const dialog = useRef<HTMLDialogElement>(null)
  const perSeat = selection.name === 'Team'
  const amount = annual ? selection.annual : selection.monthly

  return <>
    <div className="upgrade-toolbar">
      <h2>Studio plans</h2>
      <div role="group" aria-label="Billing period" className="billing-period">
        {['Monthly','Annual'].map(period => <button key={period} type="button" aria-pressed={annual === (period === 'Annual')}
          onClick={() => setAnnual(period === 'Annual')}>{period}</button>)}
      </div>
    </div>
    <div className="upgrade-grid">{plans.map(plan => <article key={plan.name} data-plan={plan.name} aria-label={plan.name + ' plan'}>
      <h3>{plan.name}</h3><p>{plan.audience}</p>
      <div className="upgrade-price"><strong>€{annual ? plan.annual / 12 : plan.monthly}</strong>
        <span>{plan.name === 'Team' ? '/ seat / month' : '/ month'}</span></div>
      <small>{plan.name === 'Free' ? 'Free studio access' : annual ? '€' + plan.annual + (plan.name === 'Team' ? ' per seat' : '') + ' billed annually' : 'Billed monthly'}</small>
      {plan.name === 'Free' ? <a className="plan-action" href="/image">Open free studio</a> :
        <button className="plan-action" type="button" onClick={() => {
          setSelection(plan)
          dialog.current?.showModal()
        }}>Preview {plan.name}</button>}
      <ul>{plan.features.map(feature => <li key={feature}>{feature}</li>)}</ul>
    </article>)}</div>
    <p className="upgrade-note">Creator and Team are proposed plans. Model usage is priced separately. <a href="/pricing">View generation rates ↗</a></p>
    <dialog className="plan-review" ref={dialog} aria-labelledby="review-heading">
      <h2 id="review-heading">{selection.name} plan preview</h2>
      <dl><div><dt>Billing period</dt><dd>{annual ? 'Annual' : 'Monthly'}</dd></div>
        <div><dt>{perSeat ? 'Estimate per seat' : 'Estimated subscription'}</dt><dd>€{amount} / {annual ? 'year' : 'month'}</dd></div></dl>
      <p>Subscriptions are in preview. You can explore the free studio today.</p>
      <form method="dialog"><button type="submit" className="plan-action">Back to plans</button></form>
    </dialog>
  </>
}
