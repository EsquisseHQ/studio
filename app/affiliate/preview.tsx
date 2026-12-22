'use client'

import { createContext, useContext, useRef, useState, type ReactNode } from 'react'
import { offer } from './offer'

const money = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0})
const ApplicationContext = createContext<()=>void>(()=>{})

export function Apply(){
  const open = useContext(ApplicationContext)
  return <button type="button" className="af-apply" onClick={open}>Apply now</button>
}

function Slider({title,min,max,step,value,change,unit}:{
  title:string,min:number,max:number,step:number,value:number,change:(value:number)=>void,unit:string
}) {
  const ratio = (value-min)/(max-min)
  const amount = unit==='month' ? value+' referrals' : money.format(value)
  return <label className="af-slider">
    {title}
    <strong>{amount} <span>/ {unit}</span></strong>
    <span className="af-track">
      <span style={{width:'calc(16px + (100% - 32px) * '+ratio+')'}}/>
      <i aria-hidden="true" style={{left:'calc((100% - 32px) * '+ratio+')'}}>‹ ›</i>
      <input type="range" min={min} max={max} step={step} value={value}
        aria-label={title} aria-valuetext={amount+' per '+unit} onChange={e=>change(e.target.valueAsNumber)}/>
    </span>
  </label>
}

export function Calculator(){
  const [referrals,setReferrals] = useState(160)
  const [spend,setSpend] = useState(200)
  const [highlight,setHighlight] = useState(11)
  const cohort = referrals*spend*offer.rate/100
  // In month m, m cohorts each earn one commission. Sum months 1 through m.
  const totals = Array.from({length:12},(_,i)=>cohort*(i+1)*(i+2)/2)
  const total = totals[11]
  return <div className="af-calc">
    <div className="af-panel">
      <Slider title="New referrals per month" min={10} max={200} step={10} value={referrals} change={setReferrals} unit="month"/>
      <Slider title="Average plan spend per referral per month" min={20} max={300} step={20} value={spend} change={setSpend} unit="referral"/>
      <div className="af-total"><div>Total estimated commission<output aria-live="polite">{money.format(total)}</output></div><Apply/></div>
    </div>
    <div className="af-plot">
      <div className="af-grid" aria-hidden="true"/>
      <ol aria-label="Estimated cumulative affiliate earnings" onMouseLeave={()=>setHighlight(11)} onBlur={()=>setHighlight(11)}>
        {totals.map((sum,i)=><li key={i}>
          <button type="button" aria-label={'Month '+(i+1)+' cumulative commission '+money.format(sum)}
            onMouseEnter={()=>setHighlight(i)} onClick={()=>setHighlight(i)} onFocus={()=>setHighlight(i)}>
            <span style={{height:sum/total*100+'%'}}>
              {highlight===i && <b>{money.format(sum)}</b>}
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
  const [countries] = useState(()=>{
    const names = new Intl.DisplayNames(['en'],{type:'region'})
    return regionCodes.split(' ').map(code=>names.of(code) || code).sort()
  })
  return <form autoComplete="off" onSubmit={e=>{e.preventDefault();onPreview()}}>
    <p>Local preview only. Use sample details. Nothing is submitted or saved.</p>
    <label>Your email<input type="email" placeholder="you@example.com" required/></label>
    <div className="af-names">
      <label>First name<input placeholder="John" pattern=".*\S.*" required/></label>
      <label>Last name<input placeholder="Doe" pattern=".*\S.*" required/></label>
    </div>
    <label>Link to your main platform<input type="url" pattern="https?://.+" placeholder="https://www.example.com" required/></label>
    <label>Your country/region<input list="af-countries" placeholder="Start typing your country…" required
      onChange={e=>{
        const value=e.target.value.trim().toLowerCase()
        e.target.setCustomValidity(countries.some(name=>name.toLowerCase()===value)?'':'Choose a country or region from the list.')
      }}/></label>
    <datalist id="af-countries">{countries.map(country=><option key={country} value={country}/>)}</datalist>
    <div className="af-rules">
      <strong>How to share Esquisse</strong>
      <p>Share your link in your own videos, posts, newsletters or community conversations. Tell your audience you may earn a commission.</p>
      <p>Exclude paid ads, brand bidding, coupon sites, self-referrals, spam and unofficial offers.</p>
      <details><summary>Affiliate Program Agreement · Draft</summary>
        <p>This example covers organic recommendations only. All rates, discounts and durations are illustrative. This preview creates no agreement, referral tracking or payment obligation.</p>
      </details>
    </div>
    <label className="af-consent"><input type="checkbox" required/>I’ve read the draft Affiliate Program Agreement.</label>
    <button className="af-apply">Continue</button>
  </form>
}

export function AffiliatePreview({children}:{children:ReactNode}){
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
        <button type="button" className="af-close" aria-label="Close" onClick={()=>dialog.current?.close()}>×</button>
        <h2 id="af-application">{link?'Your preview link':'Affiliate Program Application'}</h2>
        {visible && (!link ? <Application onPreview={()=>{
          setLink(location.origin+'/?ref=preview-'+crypto.randomUUID().slice(0,8))
          dialog.current?.scrollTo(0,0)
        }}/> : <div className="af-result">
          <p>Try opening this link in your browser. It takes you to the studio without tracking visits, applying discounts or earning commission.</p>
          <input ref={linkField} aria-label="Preview referral link" value={link} readOnly onFocus={e=>e.target.select()}/>
          <button type="button" className="af-apply" onClick={copy}>Copy link</button>
          <p role="status">{copied}</p>
        </div>)}
      </div>
    </dialog>
  </ApplicationContext.Provider>
}
