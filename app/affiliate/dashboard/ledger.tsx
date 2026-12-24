import { Label } from '../../i18n'
import { Money } from '../../display-currency'
import { useState } from 'react'
import { CommunityIcon as Icon } from '../../community/icons'
import { sum, minimumPayout, qualification } from '../offer'
import { balance, customers, entries, last, month, payouts, products, type Entry, type Customer } from './sample'
import { Breakdown, exportCSV, Metric, Modal, Pager, Status } from './ui'

function Receipt({customer,initial,close}:{customer:Customer;initial:Entry;close:()=>void}){
  const [period,choose]=useState(initial.period)
  const r=customer.rows.find(e=>e.period===period)!
  return <Modal title={'Client '+customer.id} close={close}>
    <div className="pd-pair">
      <strong>{customer.tier.name} · {r.rate}<Label text="% locked"/></strong>
      <select aria-label="Statement month" value={period} onChange={e=>choose(+e.target.value)}>
        {[...customer.rows].reverse().map(v=><option key={v.period} value={v.period}>{month(v.period,true)}</option>)}
      </select>
    </div>
    <p>{customer.channel} <Label text="· Referred"/> {month(customer.start,true)} <Label text="· Through"/> {month(customer.end-1,true)}</p>
    <div className="pd-summary">
      <div><small><Label text="Lifetime revenue"/></small><strong><Money cents={customer.net}/></strong></div>
      <div><small><Label text="Lifetime earnings"/></small><strong><Money cents={customer.commission}/></strong></div>
    </div>
    <Breakdown r={r}/>
  </Modal>
}

export function Ledger({mode}:{mode:'recent'|'earnings'|'referrals'}){
  const [page,show]=useState(0)
  const [filter,pick]=useState('All')
  const [search,query]=useState('')
  const [selected,open]=useState<Entry>()
  const referrals=mode==='referrals',recent=mode==='recent'
  const clients=new Map(customers.map(c=>[c.id,c]))
  const matches=(e:Entry)=>(filter==='All'||filter===e.product||filter===e.status)&&e.id.toLowerCase().includes(search.trim().toLowerCase())
  const filtered=entries.filter(e=>(!referrals||e.period===last)&&matches(e))
  const visible=recent?filtered.slice(0,5):filtered.slice(page*8,page*8+8)
  const headings=referrals?['Client','Channel','Qualified','Rate','Eligible through','Lifetime earnings']:['Client','Month','Product','Eligible profit','Rate','Commission','Status']
  function csv(){
    const keys=['revenue','refunds','provider','payments','infrastructure','support','eligible','rate','commission','retained'] as const
    exportCSV([['Client','Month','Product','Status',...keys.map(k=>k==='rate'?'rate %':k+' USD')],
      ...filtered.map(e=>[e.id,month(e.period,true),e.product,e.status,...keys.map(k=>k==='rate'?e.rate:(e[k]/100).toFixed(2))])],'esquisse-demo-statements.csv')
  }
  return <div className="pd-box">
    {recent?<div className="pd-inset pd-pair"><h3><Label text="Latest commissions"/></h3><a href="#earnings"><Label text="View all"/> <Icon name="right"/></a></div>:
      <div className="pd-tools pd-inset">
        <input aria-label="Search by client ID" type="search" placeholder="Search client ID" value={search} onChange={e=>{query(e.target.value);show(0)}}/>
        <select aria-label="Filter statements" value={filter} onChange={e=>{pick(e.target.value);show(0)}}>
          <option value="All"><Label text="All products"/></option>{products.map(p=><option key={p}>{p}</option>)}
          {!referrals&&<optgroup label="Status">{['Paid','Available','Pending','Reversed'].map(s=><option key={s}>{s}</option>)}</optgroup>}
        </select>
        {!referrals&&<button className="pd-button" disabled={!filtered.length} onClick={csv}><Icon name="download"/><Label text="Export CSV"/></button>}
      </div>}
    <div className="pd-scroll">
      <table className={referrals?"pd-clients":"pd-entries"} aria-label={referrals?'Referred customers':'Commission statements'}>
        <thead><tr>{headings.map(t=><th key={t}>{t}</th>)}</tr></thead>
        <tbody>{visible.map(e=>{
          const c=clients.get(e.id)!
          return <tr key={e.id+e.period} onClick={()=>open(e)}>
            <td><button className="pd-id">{e.id}<Icon name="right"/></button><small className="pd-sub">{referrals?c.channel:e.product+' · '+month(e.period,true)}</small></td>
            {referrals?<><td>{c.channel}</td><td>{c.qualified?'Yes':<><Money cents={c.net}/> / <Money cents={qualification} original="$10"/></>}</td>
              <td>{c.tier.rate}%</td><td>{month(c.end-1,true)}</td><td><Money cents={c.commission}/><small className="pd-sub">{c.qualified?"Qualified":<><Money cents={c.net}/> / <Money cents={qualification} original="$10"/></>}</small></td></>:
              <><td>{month(e.period,true)}</td><td>{e.product}</td><td><Money cents={e.eligible}/></td><td>{e.rate}%</td>
              <td><Money cents={e.commission}/><small className="pd-sub">{e.status}</small></td><td><Status value={e.status}/></td></>}
          </tr>
        })}</tbody>
      </table>
    </div>
    {!filtered.length&&<p className="pd-inset"><Label text="No matching clients. Try another ID or product."/></p>}
    {!recent&&<Pager page={page} count={filtered.length} change={show}/>}
    {selected&&<Receipt customer={clients.get(selected.id)!} initial={selected} close={()=>open(undefined)}/>}
  </div>
}

export function Earnings({referrals=false}:{referrals?:boolean}){
  return <>
    <div className="pd-stats">
      {referrals?<><Metric name="Referred clients" value={String(customers.length)} detail="Since July 2025"/>
        <Metric name="Qualified" value={String(customers.filter(c=>c.qualified).length)} detail="$10 validated revenue per client"/>
        <Metric name="Lifetime revenue" value={<Money cents={sum(customers.map(c=>c.net))}/>} detail="After refunds, before tax"/></>:
        <><Metric name="Eligible profit" value={<Money cents={sum(customers.map(c=>c.eligible))}/>} detail="Before partner commissions"/>
          <Metric name="Your earnings" value={<Money cents={sum(customers.map(c=>c.commission))}/>} detail="Includes pending commissions"/>
          <Metric name="Reversed" value={<Money cents={sum(entries.map(e=>e.reversed))}/>} detail="Already excluded from earnings"/></>}
    </div>
    <p><Label text="Select any client to inspect their monthly costs, original rate and commission."/></p>
    <Ledger key={String(referrals)} mode={referrals?'referrals':'earnings'}/>
  </>
}

export function Payouts(){
  return <>
    <div className="pd-stats">
      <Metric name="Available" value={<Money cents={balance('Available')}/>} detail="Next batch · Jan 2027"/>
      <Metric name="Pending" value={<Money cents={balance('Pending')}/>} detail="30-day review"/>
      <Metric name="Paid" value={<Money cents={balance('Paid')}/>} detail="Simulated payments"/>
    </div>
    <div className="pd-box">
      <div className="pd-inset pd-pair"><h3><Label text="Payment history"/></h3>
        <button className="pd-button" onClick={()=>exportCSV([['Payment month','Payout USD'],...payouts.map(p=>[month(p.period+2,true),(p.amount/100).toFixed(2)])],'esquisse-demo-payouts.csv')}><Icon name="download"/><Label text="Export CSV"/></button></div>
      <div className="pd-scroll"><table className="pd-payments"><thead><tr><th><Label text="Payment month"/></th><th><Label text="Commission period"/></th><th><Label text="Amount"/></th><th><Label text="Status"/></th></tr></thead>
        <tbody>{[...payouts].reverse().map(p=><tr key={p.period}><td>{month(p.period+2,true)}</td>
          <td>{p.from!==p.period?month(p.from,true)+' – ':''}{month(p.period,true)}</td>
          <td><Money cents={p.amount}/></td><td><Status value="Paid"/></td></tr>)}</tbody>
      </table></div>
    </div>
    <p><Label text="Monthly after review, with a"/> <Money cents={minimumPayout}/> <Label text="minimum. Smaller balances roll forward. No funds are transferred. Late refund rules are still under review."/></p>
  </>
}
