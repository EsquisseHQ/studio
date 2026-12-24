'use client'
import { useCopy } from '../../i18n'

import { Money, useDisplay } from '../../display-currency'
import { WipBadge } from '../../pending-menu'
import { useState,useEffect } from 'react'
import { AccountIcon } from '../../account-icon'
import { CommunityIcon as Icon } from '../../community/icons'
import { Gem, Pass } from '../pass'
import { ReferralExample } from '../preview'
import { expiry, tiers, shortUSD, sum, partner, referralLink } from '../offer'
import { current, series, last, month, qualified, customers } from './sample'
import { Earnings, Ledger, Payouts } from './ledger'
import { Copy, Metric } from './ui'
import { PackLibrary } from '../../packs/library'
import { Leaderboard } from './leaderboard'

const sections=[
  ['overview','Overview','grid'],['referrals','My referrals','profile'],['earnings','Earnings','usage'],
  ['progression','Progression','diamond'],['links','Links','affiliate'],['payouts','Payouts','wallet'],
  ['leaderboard','Leaderboard','sparkle'],['packs','Packs','packs'],['resources','Resources','folder']
] as const
const next=tiers[2]
const goal=next.threshold

function Progress(){
  const ui=useCopy()
  return <div className="pd-progress">
    <div className="pd-pair"><strong>{qualified} / {goal} {ui("qualified")}</strong><span>{ui("Gold")}</span></div>
    <progress max={goal} value={qualified} aria-label={ui("Qualified clients toward Gold")}/>
    <p>{goal-qualified} {ui("more to unlock")} {next.rate}{ui("% for new clients.")}</p>
  </div>
}

function Chart(){
  const ui=useCopy()
  const [length,range]=useState(12)
  const [hover,view]=useState<number>()
  const rows=series.slice(-length)
  const max=Math.max(...rows.map(p=>p.earned))
  const fx=useDisplay()
  const top=Math.ceil(max/20000)*20000
  const x=(i:number)=>600*i/(rows.length-1)
  const y=(v:number)=>190*(1-v/top)
  const path=rows.map((r,i)=>(i?'L':'M')+x(i)+' '+y(r.earned)).join(' ')
  const selected=hover===undefined?undefined:rows[hover]
  return <div className="pd-chart pd-box">
    <div className="pd-pair"><h3>{ui("Commission history")}</h3>
      <select aria-label={ui("Chart period")} value={length} onChange={e=>{range(+e.target.value);view(undefined)}}>
        {[6,12,18].map(n=><option key={n} value={n}>{n} {ui("months")}</option>)}
      </select>
    </div>
    <strong><Money cents={selected?.earned??sum(rows.map(r=>r.earned))}/></strong>
    <small>{selected?month(selected.period,true)+' · '+selected.count+' newly qualified':'Total including pending · '+month(rows[0].period,true)+' – '+month(last,true)}</small>
    <div className="pd-graph">
      {[4,3,2,1,0].map(t=><span key={t} style={{top:(4-t)*25+'%'}}><Money cents={t*top/4} original={shortUSD(t*top/4)}/></span>)}
      <svg viewBox="0 0 600 190" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="pd-fill" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="var(--brand-violet)" stopOpacity=".4"/><stop offset="1" stopColor="var(--brand-violet)" stopOpacity=".01"/>
        </linearGradient></defs>
        <path d={path+' L600 190 H0Z'} fill="url(#pd-fill)"/>
        <path d={path} fill="none" stroke="var(--brand-hover)" strokeWidth="2.6" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
      </svg>
      {rows.map((r,i)=><button key={r.period} aria-label={month(r.period,true)+' '+fx.centsText(r.earned)}
        aria-pressed={i===hover} style={{left:x(i)/6+'%',width:Math.min(11,98/length)+'%'}}
        onFocus={()=>view(i)} onBlur={()=>view(undefined)} onMouseEnter={()=>view(i)} onMouseLeave={()=>view(undefined)}
        onClick={()=>view(i)}>
          <i style={{top:y(r.earned)/1.9+'%'}}/>
          {(i%(length/6)===0)&&<small>{month(r.period)}</small>}
      </button>)}
    </div>
  </div>
}

function Overview(){
  const ui=useCopy()
  const now=series[last],prior=series[last-1]
  return <>
    <div className="pd-stats">
      <Metric name="December earnings" value={<Money cents={now.earned}/>} detail={'+'+Math.round((now.earned/prior.earned-1)*100)+'% from November · pending'}/>
      <Metric name="Qualified clients" value={String(qualified)} detail={'+'+now.count+' this month'}/>
      <Metric name="Referral clicks" value={now.clicks.toLocaleString('en-US')} detail={(100*now.count/now.clicks).toFixed(1)+'% qualified this month'}/>
    </div>
    <div className="pd-split">
      <Chart/>
      <div className="pd-box pd-pass">
        <div className="pd-pair"><h3>{ui("Your tier")}</h3><a href="#progression">{ui("Progression")} <Icon name="right"/></a></div>
        <Pass name={current.name}/>
        <Progress/>
      </div>
    </div>
    <Ledger mode="recent"/>
  </>
}

function Promotion(){
  const ui=useCopy()
  const [index,choose]=useState(0)
  const client=customers[index]
  const promoted=expiry(client.end,last+1,next)
  return <>
    <div className="pd-box pd-inset"><div className="pd-pair"><h3>{ui("From")} {current.name} {ui("to Gold")}</h3><a href="#links">{ui("Get a link")} <Icon name="right"/></a></div><Progress/></div>
    <div className="pd-stats">{tiers.map(t=><article className="pd-metric" key={t.name}>
      <span className="pd-tier"><Gem name={t.name}/>{t.name}{t===current?' · Current':''}</span>
      <strong>{t.rate}%</strong><small>{t.months} {ui("months ·")} {t.threshold?'After '+t.threshold+' qualified':ui("From your first client")}</small>
    </article>)}</div>
    <div className="pd-box pd-inset pd-simulation">
      <div className="pd-pair"><h3>{ui("What if you reach Gold in January?")}</h3>
        <select aria-label={ui("Simulate promotion for client")} value={index} onChange={e=>choose(+e.target.value)}>
          {customers.map((c,i)=><option key={c.id} value={i}>{c.id} · {c.tier.rate}%</option>)}
        </select>
      </div>
      <p>{ui("Referred in")} {month(client.start,true)}. This client keeps the original {client.tier.rate}{ui("% rate.")}</p>
      <div className="pd-summary">
        <div><small>{ui("Without promotion")}</small><strong>{client.end-last-1} {ui("months")}</strong><span>{ui("Through")} {month(client.end-1,true)}</span></div>
        <div><small>{ui("With Gold")}</small><strong>{promoted-last-1} {ui("months")}</strong><span>{ui("Through")} {month(promoted-1,true)}</span></div>
      </div>
      <p>{ui("The new term replaces the remaining time. It does not stack. Expired referrals stay expired. Your next referral after promotion would start at")} {next.rate}{ui("% for")} {next.months} {ui("months.")}</p>
    </div>
    <div className="pd-box pd-inset pd-badges">
      <h3>{ui("Milestones")}</h3>
      {([1,10,50,100]).map(n=><div key={n} className="pd-pair">
        <span className="pd-tier"><AccountIcon name={n<=qualified?'check':'diamond'}/>{n===1?ui("First qualified referral"):n+' qualified clients'}</span>
        <small>{n<=qualified?month(customers[n-1].start,true):n-qualified+' to go'}</small>
      </div>)}
      <a href="#leaderboard">{ui("See your private rank")} <Icon name="right"/></a>
    </div>
  </>
}

function Links({campaigns,add}:{campaigns:string[];add:(slug:string)=>void}){
  const ui=useCopy()
  const [creating,show]=useState(false)
  const [name,edit]=useState('')
  const slug=name.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
  const duplicate=campaigns.includes(slug)
  const displayURL=(url:string)=>url.replace('https://','')
  const campaignURL=(source:string)=>referralLink+'?source='+source
  function reset(){
    edit('')
    show(false)
  }
  return <>
    <section className="pd-box pd-inset pd-share">
      <div className="pd-share-fields">
        <div><h3>{ui("Referral link")}</h3>
          <div className="pd-share-value"><code>{displayURL(referralLink)}</code><Copy text={referralLink} label="Copy link"/></div>
        </div>
      </div>
      <div className="pd-pair">
        {!creating&&<button className="pd-create" onClick={()=>show(true)}><Icon name="plus"/>{ui("Create tracking link")}</button>}
        <small>{ui("Opens the After Hours pack · No paid commissions.")}</small>
      </div>
      {creating&&<form onSubmit={e=>{
        e.preventDefault()
        if(!slug||duplicate)return
        add(slug)
        reset()
      }} onKeyDown={e=>{if(e.key==='Escape')reset()}}>
        <label htmlFor="pd-campaign">{ui("Campaign name")}</label>
        <div className="pd-tools">
          <input id="pd-campaign" autoFocus maxLength={40} placeholder={ui("e.g. YouTube tutorial")} value={name}
            onChange={e=>edit(e.target.value)} aria-describedby="pd-source" aria-invalid={duplicate||!!name&&!slug}/>
          <button className="pd-primary" disabled={!slug||duplicate}>{ui("Create link")}</button>
          <button className="pd-button" type="button" onClick={reset}>{ui("Cancel")}</button>
        </div>
        <small id="pd-source" aria-live="polite">{duplicate?ui("This campaign already exists."):slug?campaignURL(slug):
          name?ui("Use letters A–Z or numbers."):ui("Add a source to your link to tell campaigns apart.")}</small>
      </form>}
      {!!campaigns.length&&<div className="pd-campaigns">
        <h3>{ui("Tracking links")}</h3>
        <small>{ui("Saved until you reload this demo.")}</small>
        {campaigns.map(source=><div className="pd-pair" key={source}>
          <code>{displayURL(campaignURL(source))}</code><Copy text={campaignURL(source)} label="Copy link" accessibleLabel={`Copy ${source} link`}/>
        </div>)}
      </div>}
    </section>
    <ReferralExample/>
  </>
}

function Resources(){
  const ui=useCopy()
  const disclosure='I may earn a commission if you use my Esquisse referral link.'
  return <>
    <div className="pd-box pd-inset pd-links"><h3>{ui("Creator kit")}</h3>
      <div className="pd-pair"><span className="pd-tier"><img width="42" height="42" src="/esquisse-logo.png" alt=""/>Esquisse logo · PNG</span>
        <a href="/esquisse-logo.png" download="esquisse.png">{ui("Download")} <Icon name="download"/></a></div>
      <p>{ui("Share a workflow you actually use. Show the result, the steps and the cost of each attempt. Put the commission disclosure beside your link.")}</p>
      <a href="/creator-hub/help-center">{ui("Browse studio guides")} <Icon name="right"/></a>
    </div>
    <div className="pd-box pd-inset pd-links"><h3>{ui("Example disclosure")}</h3><p>{disclosure}</p><Copy text={disclosure} label="Copy text"/></div>
    <div className="pd-box pd-inset pd-links"><h3>{ui("How commissions work")}</h3>
      <p>{ui("Every product counts. Credit purchases count on consumption. Only Esquisse fees count for BYOK. The original referral rate applies to positive eligible profit after costs.")}</p>
      <a href="/affiliate#calculator">{ui("Try the calculator")} <Icon name="right"/></a>
    </div>
  </>
}

export function Dashboard(){
  const ui=useCopy()
  const [campaigns,setCampaigns]=useState<string[]>([])
  const [listed,share]=useState(false)
  const [active,set]=useState<typeof sections[number]>(sections[0])
  useEffect(()=>{
    function read(){
      set(sections.find(s=>s[0]===location.hash.slice(1))??sections[0])
      window.scrollTo(0,0)
    }
    read()
    window.addEventListener('hashchange',read)
    return ()=>window.removeEventListener('hashchange',read)
  },[])
  const [view,title]=active
  useEffect(()=>{
    const nav=document.querySelector<HTMLElement>('.pd-sidebar nav')
    const link=nav?.querySelector<HTMLElement>('[aria-current]')
    if(nav&&link)nav.scrollLeft+=link.getBoundingClientRect().left-nav.getBoundingClientRect().left-10
  },[view])
  return <main className="pd">
    <aside className="pd-sidebar">
      <a className="pd-back" href="/affiliate"><Icon name="left"/>{ui("Affiliate program")}</a>
      <div className="pd-user"><img src="/studies/portrait.webp" alt=""/><div><strong>@{partner}</strong><small>{current.name} {ui("partner")}</small></div></div>
      <nav aria-label={ui("Partner dashboard")}>{sections.map(([key,label,icon])=>
        <a key={key} href={'#'+key} aria-current={key===view?'page':undefined}><AccountIcon name={icon}/>{label}{key==='packs'&&<WipBadge/>}</a>)}</nav>
    </aside>
    <section className="pd-content">
      <header className="pd-heading"><div><h1>{title}</h1><p>{view==='packs'?ui("Packs saved to your account · Simulated affiliation"):ui("Demo account · December 2026 · Simulated data only")}</p></div>
        {view==='overview'&&<a className="pd-primary" href="#links"><AccountIcon name="affiliate"/>{ui("Referral link")}</a>}
      </header>
      {view==='overview'&&<Overview/>}
      {view==='referrals'&&<Earnings referrals/>}
      {view==='earnings'&&<Earnings/>}
      {view==='progression'&&<Promotion/>}
      {view==='payouts'&&<Payouts/>}
      {view==='leaderboard'&&<Leaderboard visible={listed} share={share}/>}
      {view==='links'&&<Links campaigns={campaigns} add={slug=>setCampaigns(prev=>[slug,...prev])}/>}
      {view==='packs'&&<PackLibrary dashboard/>}
      {view==='resources'&&<Resources/>}
    </section>
  </main>
}
