'use client'
import { EsquisseMark } from './esquisse-mark'
import { Label, useCopy } from './i18n'

import { useDisplay } from './display-currency'
import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { RoutingChoice, RoutingIcon, useRouting } from './agent/auto-routing'
import { priorities, usd, type Decision, type Priority, type RouteOption, type PreviousRoute } from '../lib/regie-routing'
import { recordComparison } from '../lib/routing-history'
import { authClient } from '../lib/auth-client'
import { RouteModelMark } from './route-model-mark'
import './studio-provider.css'

type Studio='image'|'video'|'audio'|'chat'|'battle'

function position(panel:HTMLElement, trigger:HTMLElement) {
  const {right,top,bottom} = trigger.getBoundingClientRect()
  const {offsetWidth:w,offsetHeight:h} = panel
  const y = top > h+16 || top > innerHeight-bottom ? top-h-7 : bottom+7
  panel.style.left = Math.max(8,Math.min(right-w,innerWidth-w-8))+'px'
  panel.style.top = Math.max(8,Math.min(y,innerHeight-h-8))+'px'
}

const marks:Record<string,string>={WaveSpeed:'/competitors/wavespeed.ai.png',fal:'/competitors/fal.ai.png',OpenRouter:'/competitors/openrouter.ai.png'}
function Mark({name}:{name:string}) {
  if(name==='Esquisse')return <EsquisseMark className="provider-mark"/>
  return <img className="provider-mark" src={marks[name]} alt="" width="22" height="22"/>
}

type Context={
  prompt?:string; primary?:string; second?:string; model?:string; operation?:string
  size?:string; ratio?:string; pinned?:boolean; studioQuote?:RouteOption
  regie?:{priority:Priority;providers:string[];change:(priority:Priority,providers:string[])=>void}
}
type Options={price?:string;busy?:boolean}

const modes={auto:'Auto',cost:'Cheapest',speed:'Fastest'} as const
type Mode=keyof typeof modes
export type ModelRouting={mode?:Mode;label?:string;pick:(mode?:Mode)=>void}
export function ModelChoices({routing,close,skipAuto=false}:{routing:ModelRouting;close:()=>void;skipAuto?:boolean}) {
  const ui=useCopy()
  return <div className="route-models" role="group" aria-label={ui("Automatic model selection")}>
    {(Object.keys(modes) as Mode[]).filter(key=>!skipAuto || key!=='auto').map(key=>
      <button key={key} type="button" className="route-mode" data-route={key} aria-pressed={routing.mode===key}
        aria-label={modes[key]+' model'} title={key==='auto'?ui("Follow provider routing"):modes[key]+' compatible model'}
        onClick={()=>{routing.pick(key);close()}}><RoutingIcon name={key}/>{modes[key]}</button>)}
  </div>
}

export function useRoutePrice(){
  const fx=useDisplay()
  return (route?:Decision)=>{
    const total=route?.offers?.[0]?.total
    if(total==null||!route?.estimate)return route?.estimate
    return fx.text(total,route.estimate).replace(/^≈ /,'')
  }
}

function OfferComparison({route}:{route:Decision}){
  const ui=useCopy()
  const fx=useDisplay()
  const [picked,other,...rest]=route.offers??[]
  if(!picked||!other)return <small>{ui("No comparable offer from another selected provider.")}</small>
  const delta=Number((other.total-picked.total).toFixed(7))
  const percent=other.total>0?Math.abs(delta)/other.total*100:0
  const difference=other.total>0?(percent<0.1?'<0.1':Number(percent.toFixed(1)))+'%':fx.text(Math.abs(delta),usd.format(Math.abs(delta)))
  return <section className="route-comparison" aria-label={ui("Provider comparison")}>
    {[picked,other,...rest].map(o=><div key={o.provider} data-selected={o===picked}>
      <Mark name={o.provider}/><span>{o.provider}</span><b>{fx.amount(o.total,usd.format(o.total))}</b>
    </div>)}
    <strong data-delta={Math.sign(delta)}>
      {delta===0?ui("Same price"):(delta>0?'Save ':'Extra cost ')+difference} {ui("vs")} {other.provider}
    </strong>
    {route.fallback && <small>{ui("Auto fallback ·")} {route.fallback}</small>}
  </section>
}

type PreviewAction={blocked?:boolean;onPreview?:()=>void}
export function GenerationPreview({route,priority,count,busy,edit,sidebarClass,chatRates,blocked,onPreview}:PreviewAction & {
  route:Decision; priority:Priority; count:number; busy:boolean; edit:()=>void; sidebarClass?:string
  chatRates?:React.ReactNode
}) {
  const ui=useCopy()
  const id=useId()
  const trigger=useRef<HTMLButtonElement>(null)
  const {data:session,isPending}=authClient.useSession()
  const panel=useRef<HTMLDivElement>(null)
  const [notice,setNotice]=useState<{text:string}>()
  useEffect(()=>{
    if(!notice)return
    const timer=setTimeout(()=>setNotice(undefined),3000)
    return ()=>clearTimeout(timer)
  },[notice])
  useEffect(()=>{
    const node=panel.current
    if(!node)return
    function align(){
      if(node?.matches(':popover-open') && trigger.current)position(node,trigger.current)
    }
    const observer=new ResizeObserver(align)
    observer.observe(node)
    window.addEventListener('resize',align)
    window.addEventListener('scroll',align,true)
    return ()=>{
      observer.disconnect()
      window.removeEventListener('resize',align)
      window.removeEventListener('scroll',align,true)
    }
  },[])
  const close=()=>{panel.current?.hidePopover();trigger.current?.focus()}
  // Show the comparison unit alongside the price, even when the draft differs.
  const unit=route.unit?.split(' · ')[0].replace(/ per model$/,'')
  const label=chatRates?'Routing preview':'Generation preview'
  const providerMark=route.provider && <span className="generate-provider"><Mark name={route.provider}/>{route.provider}</span>
  const routePrice=useRoutePrice()
  const estimate=route.estimate?'≈ '+routePrice(route):'View details'
  const reference=sidebarClass && unit && (unit.endsWith(' s') || unit.endsWith(' characters'))?unit:undefined
  const priceButton=<button className={chatRates?'pg-route-price':'route-price'} type="button" ref={trigger} popoverTarget={id}
      aria-label={chatRates?undefined:(route.estimate?'Compare prices · '+estimate:ui("View details"))}
      onClick={()=>{if(!isPending && !panel.current?.matches(':popover-open'))recordComparison(route,session?.user.id)}}
      aria-haspopup="dialog" disabled={busy} aria-live="polite" title={'Preview only · '+route.detail}>
      {chatRates ? <>
        <span className="pg-route-quote">{providerMark}<b>{estimate}</b></span>
        <small>{route.demo?ui("Demo"):ui("Preview")} · {unit}{count>1?' × '+count:''}</small>
      </> : <>
        <b>{estimate}</b>{reference && <span>{reference}</span>}
      </>}
    </button>
  function preview(){
    if(!route.provider || !route.estimate || blocked || busy)return
    panel.current?.hidePopover()
    if(!isPending)recordComparison(route,session?.user.id)
    onPreview?.()
    setNotice({text:[route.demo?'Demo':'Preview only',route.model,route.provider,estimate,'No charge'].join(' · ')})
  }
  return <>
    {chatRates ? priceButton : <div className={'route-action '+(sidebarClass?sidebarClass+' sidebar-route-trigger':'generate image-review-trigger')}>
      <button type="button" className="route-generate" disabled={busy||blocked||!route.provider||!route.estimate}
        aria-label={count>1?'Generate '+count:ui("Generate")} title={ui("Preview only · No charge")} onClick={preview}>
        <span>{count>1?'Generate '+count:ui("Generate")}</span>
        {route.provider && <span className="route-source">{sidebarClass && route.demo && ui("Demo · ")}{providerMark}</span>}
      </button>
      {priceButton}
    </div>}
    {notice && createPortal(<div role="status" className="route-notice">{notice.text}</div>,document.body)}
    {typeof document!=='undefined' && createPortal(<div id={id} ref={panel} popover="auto" role="dialog" aria-label={label}
      className="studio-provider-panel generation-preview"
      onToggle={event=>{if(event.newState==='open' && trigger.current){
        position(event.currentTarget,trigger.current)
        event.currentTarget.querySelector('button')?.focus({preventScroll:true})
      }}}>
      <header><strong>{label}</strong>
        <button type="button" aria-label={ui("Close preview")} onClick={close}>
          <svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>
        </button>
      </header>
      <div aria-live="polite">
        {route.provider ? <>
          <div className="generation-model">
            <RouteModelMark name={route.model} modelId={route.modelId}/>
            <div><strong>{route.model}</strong><small>{route.unit}</small></div>
          </div>
          {(route.offers?.length??0)<2 && <div className="generation-line"><span>{ui("Provider")}</span>
            <b><Mark name={route.provider}/>{route.provider}</b>
          </div>}
          <OfferComparison route={route}/>
          {route.fallbackFrom && <small role="status">{route.fallbackFrom} {ui("unavailable · Switched to")} {route.provider}</small>}
          {route.supplier && route.supplier!==route.provider &&
            <div className="generation-line"><span>{ui("Supplier")}</span><b>{route.supplier}</b></div>}
          <div className="generation-line"><span>{ui("Routing")}</span>
            <b data-route={priority}><RoutingIcon name={priority}/>{priorities[priority]}{route.duration && ' · '+route.duration}</b>
          </div>
          {route.priceOnly && <small className="generation-warning">{ui("No timing data. Showing the lowest available price only.")}</small>}
          {chatRates && priority==='quality' && <small>{route.reason}</small>}
          {chatRates && <div className="pg-preview-rates"><small>{ui("Model catalog rates")}</small>{chatRates}</div>}
          <div className="generation-line generation-total"><strong>{sidebarClass||chatRates?ui("Reference total"):ui("Estimated total")}</strong><b title={route.estimate}>{routePrice(route)}</b></div>
          {chatRates && <small>{ui("Based on 1,000 input and 1,000 output tokens per model.")}</small>}
          {sidebarClass && <small>{ui("Based on the unit above. Your draft may differ.")}</small>}
          <small>{ui("Fees included ·")} {route.demo?ui("Demo"):ui("Preview only")} {ui("· No charge")}</small>
        </>:<p>{route.detail}</p>}
      </div>
      <button type="button" className="generation-edit" onClick={()=>{close();edit()}}>{ui("Change providers")}</button>
    </div>,document.body)}
  </>
}

export function useStudioProvider(kind:Studio,count=1,context:Context={}) {
  const routePrice=useRoutePrice()
  const native=kind==='battle'?'OpenRouter':'Esquisse'
  const fixed=kind==='chat'||kind==='battle'?'models':kind
  const specialist=context.operation && !['edit','create'].includes(context.operation)
  const sources=kind==='battle'?[native]:fixed==='models'?[native,'OpenRouter']:
    fixed==='audio'||specialist?[native,'fal']:[native,'WaveSpeed','fal']
  const [allowed,setAllowed]=useState([native])
  const [preference,setPreference]=useState<Priority>('cost')
  const [selection,setSelection]=useState<Mode|'fixed'>(context.pinned?'fixed':'auto')
  const selected=context.regie?.providers??allowed
  const enabled=sources.filter(source=>selected.includes(source))
  const multiple=enabled.length>1
  const mode=!specialist && !context.second && selection!=='fixed' && (!context.primary || context.primary==='auto')
    ?selection:undefined
  const shortcut=mode==='cost'||mode==='speed'?mode:undefined
  // Auto or a fixed model on the native account keeps the original studio action.
  const active=multiple || enabled[0]!==native || !!shortcut
  const priority=shortcut??(multiple?(context.regie?.priority??preference):'cost')
  const routing=useRouting(active?priority:undefined,context.primary??'auto',fixed,{
    count:fixed==='models'?1:count,second:context.second,operation:context.operation,agentic:!!context.regie,
    providers:enabled,model:selection==='fixed'||specialist?context.model:undefined,
    size:context.size,ratio:context.ratio
  },context.studioQuote)
  const [last,setLast]=useState<PreviousRoute & {key:string}>()
  const key=JSON.stringify([routing.owner,routing.example,kind,enabled,priority,count,selection,context.primary,
    context.second,context.operation,context.model,context.size,context.ratio,context.prompt])
  const previous=multiple && last?.key===key?last:undefined
  const route=routing.decide(context.prompt??'',enabled,previous)
  const {provider,model,modelId,unit,fallbackFrom}=route??{}
  useEffect(()=>{
    if(!multiple){setLast(undefined);return}
    if(provider && model && unit && !fallbackFrom)setLast({key,provider,model,modelId,unit})
  },[key,multiple,provider,model,modelId,unit,fallbackFrom])
  const [anchor,setAnchor] = useState<HTMLButtonElement|null>(null)
  const panel = useRef<HTMLDivElement>(null)
  const id = useId()

  useEffect(()=>{
    const node=panel.current
    if(!node || !anchor)return
    function align(){if(node?.matches(':popover-open') && anchor)position(node,anchor)}
    const observer=new ResizeObserver(align)
    observer.observe(node)
    observer.observe(anchor)
    window.addEventListener('resize',align)
    window.addEventListener('scroll',align,true)
    return ()=>{
      observer.disconnect()
      window.removeEventListener('resize',align)
      window.removeEventListener('scroll',align,true)
    }
  },[anchor])

  function configure(providers:string[],next:Priority) {
    if(context.regie)context.regie.change(next,providers)
    else {setAllowed(providers);setPreference(next)}
    if(providers.length===1 && providers[0]===native)routing.tryExample(false)
  }
  function change(next:Priority) {
    if(shortcut && shortcut!==next)setSelection('auto')
    configure(enabled,next)
  }
  const models:ModelRouting={mode,label:mode && modes[mode],pick(next){
    setSelection(next??'fixed')
    if(multiple && next && next!=='auto')configure(enabled,next)
    if(!multiple && enabled[0]===native && (!next||next==='auto'))routing.tryExample(false)
  }}
  function toggleSource(source:string) {
    const next=enabled.includes(source)?enabled.filter(item=>item!==source):[...enabled,source]
    if(next.length)configure(next,next.length>1?priority:'cost')
  }

  function picker({price,busy}:Options={}) {
    const label=multiple?priorities[priority]:enabled[0]??'Select provider'
    return <div className="studio-provider">
      <span><Label text="Provider"/></span>
      <button className="provider-trigger" type="button" ref={setAnchor} disabled={!anchor||busy}
        aria-label={'Provider: '+label+(multiple?', '+enabled.length+' providers':'')} aria-haspopup="dialog" popoverTarget={id}
        data-preview={active} data-route={priority} title={route?.detail??'Providers'}>
        {multiple?<span className="provider-stack">{enabled.map(source=><Mark key={source} name={source}/>)}</span>:enabled.length>0 && <Mark name={label}/>}
        {multiple && <RoutingIcon name={priority}/>}{label}
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>
      </button>
      {anchor && createPortal(<div ref={panel} id={id} role="dialog" aria-label="Choose provider"
        className="studio-provider-panel" popover="auto"
        onToggle={e=>{if(e.currentTarget.matches(':popover-open')){
          e.currentTarget.scrollTop=0
          position(e.currentTarget,anchor)
          e.currentTarget.querySelector<HTMLInputElement>('input:checked:not(:disabled),input:not(:disabled)')?.focus({preventScroll:true})
        }}}>
        <div className="routing-head"><strong><Label text="Providers"/></strong></div>
        <div className="route-sources" role="group" aria-label="Allowed providers">
          {sources.map(source=>{
            const checked=enabled.includes(source)
            const offer=checked && route?routing.decide(context.prompt??'',[source]):undefined
            return <label key={source}>
              <Mark name={source}/><span>{source}</span>
              <small title={offer?.estimate}>{routePrice(offer)??(!active && source===native?price:offer && route?.provider?'No offer':undefined)}</small>
              <input type="checkbox" aria-label={source} checked={checked} disabled={checked && !multiple}
                onChange={()=>toggleSource(source)}/>
            </label>
          })}
        </div>
        <a className="provider-connect" href="/more/api?view=providers" target="_blank" rel="noopener">
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M4 10h12M10 4v12"/></svg>
          <Label text="Connect provider"/>
        </a>
        {multiple && <div className="routing-options">
          <strong><Label text="Routing"/></strong>
          <RoutingChoice priority={priority} change={change}/>
        </div>}
        {route && <div className="routing-result" role="status">
          {route.provider ? <>
            <div><Mark name={route.provider}/><strong>{route.model}</strong><b title={route.estimate}>≈ {routePrice(route)}</b></div>
            <small>{route.provider} · {route.unit}{route.duration && ' · '+route.duration}</small>
            {route.fallbackFrom && <small>{route.fallbackFrom} <Label text="unavailable · Fallback active"/></small>}
            {route.priceOnly && <small>{route.reason}</small>}
            <small>{route.demo?'Demo':'Preview only'}{route.provider!=='Esquisse' && ' · Fees included'}</small>
          </>:<p>{route.detail}</p>}
          {(routing.example || route.priceOnly || !route.provider && route.detail!=='Checking providers…') &&
            <button type="button" onClick={()=>routing.tryExample(!routing.example)}>{routing.example?'Exit demo':'Try demo'}</button>}
        </div>}
      </div>,document.body)}
    </div>
  }

  function simulate(className:string,action:PreviewAction={}) {
    if((kind==='video'||kind==='audio') && route) {
      if(multiple)return <GenerationPreview route={route} priority={priority} count={count} busy={false}
        sidebarClass={className} edit={()=>panel.current?.showPopover()} {...action}/>
      return <button type="button" className={className} disabled title={'Preview only · '+route.detail}>
        {count>1?'Generate '+count:'Generate'}
      </button>
    }
    return <button type="button" className={className+' provider-simulate'} aria-label="Review provider route" title={route?.estimate}
      onClick={()=>panel.current?.showPopover()}>{route?.estimate?(route.demo?'Demo · ':'Preview · ')+routePrice(route):'Review routing'}</button>
  }
  return {preview:active && kind!=='chat',multiple,picker,simulate,route,models,priority,owner:routing.owner,
    decide:(text:string)=>routing.decide(text,enabled,text===context.prompt?.trim()?previous:undefined),
    editProviders:()=>panel.current?.showPopover(),
    reset:()=>{configure([native],'cost');setSelection('fixed')}}
}
