'use client'
import { useCopy } from '../i18n'

import { Money, useDisplay } from '../display-currency'
import { createContext, useContext, useRef, useState, type ReactNode } from 'react'
import { projection, shortUSD, referralLink, referralPath } from './offer'


const ApplicationContext = createContext<()=>void>(()=>{})

export function Apply(){
  const ui=useCopy()
  const open = useContext(ApplicationContext)
  return <button type="button" className="af-apply" onClick={open}>{ui("Apply now")}</button>
}

function Slider({title,min,max,step,value,change,unit}:{
  title:string,min:number,max:number,step:number,value:number,change:(value:number)=>void,unit:string
}) {
  const fx=useDisplay()
  const ratio = (value-min)/(max-min)
  const amount = unit==='month' ? value+' referrals' : fx.text(value,shortUSD(value*100))
  return <label className="af-slider">
    {title}
    <strong title={unit!=='month'&&fx.converted?fx.title(value):undefined}>{amount} <span>/ {unit}</span></strong>
    <span className="af-track">
      <span style={{width:'calc(16px + (100% - 32px) * '+ratio+')'}}/>
      <i aria-hidden="true" style={{left:'calc((100% - 32px) * '+ratio+')'}}>‹ ›</i>
      <input type="range" min={min} max={max} step={step} value={value}
        aria-label={title} aria-valuetext={amount+' per '+unit} onChange={e=>change(e.target.valueAsNumber)}/>
    </span>
  </label>
}

export function Calculator(){
  const ui=useCopy()
  const fx=useDisplay()
  const [referrals,setReferrals] = useState(5)
  const [spend,setSpend] = useState(12)
  const [highlight,setHighlight] = useState(11)
  const totals = projection(referrals,spend*100)
  const total = totals[11]
  return <div className="af-calc">
    <div className="af-panel">
      <Slider title={ui("New qualified clients per month")} min={1} max={100} step={1} value={referrals} change={setReferrals} unit="month"/>
      <Slider title={ui("Monthly eligible profit per client")} min={1} max={100} step={1} value={spend} change={setSpend} unit="client"/>
      <div className="af-total"><div>{ui("Estimated first-year earnings")}<output aria-live="polite">{fx.amount(total/100,shortUSD(total))}</output></div><Apply/></div>
    </div>
    <div className="af-plot">
      <div className="af-grid" aria-hidden="true"/>
      <ol aria-label={ui("Estimated cumulative affiliate earnings")} >
        {totals.map((sum,i)=><li key={i}>
          <button type="button" aria-label={'Month '+(i+1)+' cumulative commission '+fx.text(sum/100,shortUSD(sum))}
            onMouseEnter={()=>setHighlight(i)} onClick={()=>setHighlight(i)} onFocus={()=>setHighlight(i)}>
            <span style={{height:sum/total*100+'%'}}>
              {highlight===i && <b>{fx.amount(sum/100,shortUSD(sum))}</b>}
            </span>
            <small>{i+1}</small>
          </button>
        </li>)}
      </ol>
    </div>
  </div>
}

const regionCodes = 'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW'

function Application({onPreview}:{onPreview:()=>void}){
  const ui=useCopy()
  const [countries] = useState(()=>{
    const names = new Intl.DisplayNames(['en'],{type:'region'})
    return regionCodes.split(' ').map(code=>names.of(code) || code).sort()
  })
  return <form autoComplete="off" onSubmit={e=>{e.preventDefault();onPreview()}}>
    <p>{ui("Local preview only. Use sample details. Nothing is submitted or saved.")}</p>
    <label>{ui("Your email")}<input type="email" placeholder="you@example.com" required/></label>
    <div className="af-names">
      <label>{ui("First name")}<input placeholder={ui("John")} pattern=".*\S.*" required/></label>
      <label>{ui("Last name")}<input placeholder={ui("Doe")} pattern=".*\S.*" required/></label>
    </div>
    <label>{ui("Link to your main platform")}<input type="url" pattern="https?://.+" placeholder="https://www.example.com" required/></label>
    <label>{ui("Your country/region")}<input list="af-countries" placeholder={ui("Start typing your country…")} required
      onChange={e=>{
        const value=e.target.value.trim().toLowerCase()
        e.target.setCustomValidity(countries.some(name=>name.toLowerCase()===value)?'':'Choose a country or region from the list.')
      }}/></label>
    <datalist id="af-countries">{countries.map(country=><option key={country} value={country}/>)}</datalist>
    <div className="af-rules">
      <strong>{ui("How to share Esquisse")}</strong>
      <p>{ui("Share your link in your own videos, posts, newsletters or community conversations. Tell your audience you may earn a commission.")}</p>
      <p>{ui("Exclude paid ads, brand bidding, coupon sites, self-referrals, spam and unofficial offers.")}</p>
      <details><summary>{ui("Affiliate Program Agreement · Draft")}</summary>
        <p>{ui("This example covers organic recommendations only. All rates and durations are illustrative. This preview creates no agreement, referral tracking or payment obligation.")}</p>
      </details>
    </div>
    <label className="af-consent"><input type="checkbox" required/>{ui("I’ve read the draft Affiliate Program Agreement.")}</label>
    <button className="af-apply">{ui("Continue")}</button>
  </form>
}

export function AffiliatePreview({children}:{children:ReactNode}){
  const ui=useCopy()
  const dialog = useRef<HTMLDialogElement>(null)
  const [visible,setVisible] = useState(false)
  const [link,setLink] = useState('')
  const [copied,setCopied] = useState('')
  const linkField = useRef<HTMLInputElement>(null)
  function show(){
    setVisible(true)
    dialog.current?.showModal()
  }
  async function copy(){
    try {
      await navigator.clipboard.writeText(link)
      setCopied('Copied')
    } catch {
      linkField.current?.select()
      setCopied('Select and copy the link above')
    }
  }
  return <ApplicationContext.Provider value={show}>
    {children}
    <dialog className="af-dialog" ref={dialog} aria-labelledby="af-application"
      onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}
      onClose={()=>{setVisible(false);setLink('');setCopied('')}}>
      <div>
        <button type="button" className="af-close" aria-label={ui("Close")} onClick={()=>dialog.current?.close()}>×</button>
        <h2 id="af-application">{link?ui("Your preview link"):ui("Affiliate Program Application")}</h2>
        {visible && (!link ? <Application onPreview={()=>{
          setLink(referralLink)
          dialog.current?.scrollTo(0,0)
        }}/> : <div className="af-result">
          <p>{ui("Sample account · No visits are tracked in this preview.")}</p>
          <input ref={linkField} aria-label={ui("Preview referral link")} value={link} readOnly onFocus={e=>e.target.select()}/>
          <button type="button" className="af-apply" onClick={copy}>{ui("Copy link")}</button>
          <p role="status">{copied}</p>
          <a className="af-secondary" href={referralPath}>{ui("Try link locally")}</a>
          <a className="af-secondary" href="/affiliate/dashboard">{ui("Preview dashboard")}</a>
        </div>)}
      </div>
    </dialog>
  </ApplicationContext.Provider>
}

export function ReferralExample(){
  const ui=useCopy()
  return <div className="af-discounts">
    <h3>{ui("One referral, one month")}</h3>
    <div className="af-plan"><span>{ui("Provider usage with a personal key")}</span><strong><Money cents={10000}/></strong></div>
    <div className="af-plan"><span>Esquisse fee · 12.5%</span><strong><Money cents={1250}/></strong></div>
    <div className="af-plan"><span>{ui("Example direct costs")}</span><strong>−<Money cents={250}/></strong></div>
    <div className="af-plan"><span>{ui("Eligible profit")}</span><strong><Money cents={1000}/></strong></div>
    <div className="af-plan"><span>{ui("Gold commission · 70%")}</span><strong><Money cents={700}/></strong></div>
    <p>{ui("Illustration before tax. Calculations use USD. The provider bills the customer separately.")}</p>
  </div>
}
