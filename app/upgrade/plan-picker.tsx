'use client'
import { useCopy } from '../i18n'

import { useRef, useState } from 'react'

import { plans } from './plans'

type Plan = typeof plans[number]

export function PlanPicker() {
  const ui=useCopy()
  const [annual, setAnnual] = useState(false)
  const [selection, setSelection] = useState<Plan>(plans[1])
  const dialog = useRef<HTMLDialogElement>(null)
  const perSeat = selection.name === 'Team'
  const amount = annual ? selection.annual : selection.monthly

  return <>
    <div className="upgrade-toolbar">
      <h2>{ui("Studio plans")}</h2>
      <div role="group" aria-label={ui("Billing period")} className="billing-period">
        {['Monthly','Annual'].map(period => <button key={period} type="button" aria-pressed={annual === (period === 'Annual')}
          onClick={() => setAnnual(period === 'Annual')}>{period}</button>)}
      </div>
    </div>
    <div className="upgrade-grid">{plans.map(plan => <article key={plan.name} data-plan={plan.name} aria-label={plan.name + ' plan'}>
      <h3>{plan.name}</h3><p>{plan.audience}</p>
      <div className="upgrade-price"><strong>€{annual ? plan.annual / 12 : plan.monthly}</strong>
        <span>{plan.name === 'Team' ? '/ seat / month' : '/ month'}</span></div>
      <small>{plan.name === 'Free' ? ui("Free studio access") : annual ? '€' + plan.annual + (plan.name === 'Team' ? ' per seat' : '') + ' billed annually' : ui("Billed monthly")}</small>
      {plan.name === 'Free' ? <a className="plan-action" href="/image">{ui("Open free studio")}</a> :
        <button className="plan-action" type="button" onClick={() => {
          setSelection(plan)
          dialog.current?.showModal()
        }}>{ui("Preview")} {plan.name}</button>}
      <ul>{plan.features.map(feature => <li key={feature}>{feature}</li>)}</ul>
    </article>)}</div>
    <p className="upgrade-note">{ui("Creator and Team are proposed plans. Model usage is priced separately.")} <a href="/pricing">{ui("View generation rates ↗")}</a></p>
    <dialog className="plan-review" ref={dialog} aria-labelledby="review-heading">
      <h2 id="review-heading">{selection.name} {ui("plan preview")}</h2>
      <dl><div><dt>{ui("Billing period")}</dt><dd>{annual ? ui("Annual") : ui("Monthly")}</dd></div>
        <div><dt>{perSeat ? ui("Estimate per seat") : ui("Estimated subscription")}</dt><dd>€{amount} / {annual ? 'year' : 'month'}</dd></div></dl>
      <p>{ui("Subscriptions are in preview. You can explore the free studio today.")}</p>
      <form method="dialog"><button type="submit" className="plan-action">{ui("Back to plans")}</button></form>
    </dialog>
  </>
}
