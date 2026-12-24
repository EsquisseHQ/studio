'use client'
import { useCopy } from '../i18n'

import { useEffect, useId, useState } from 'react'
import { authClient } from '../../lib/auth-client'
import { demoOptions } from '../../lib/provider-demo'
import { chooseRoute, priorities, type Priority, type Task, type RouteOption, type Decision, type RouteScope, type PreviousRoute } from '../../lib/regie-routing'

export function useRouting(priority:Priority|undefined,primary:string,fixed:Task,scope:RouteScope={},studioQuote?:RouteOption) {
  const {data,isPending,error}=authClient.useSession()
  const demo=!data && error?.status===503
  const owner=data?.user.id
  const view=scope.agentic?'regie':fixed
  const [state,setState]=useState<{owner:string;view:string;options:RouteOption[];error?:string}>()
  const [example,tryExample]=useState(false)
  const active=priority!==undefined
  useEffect(()=>{
    if(!active || example) return
    if(demo) {
      const read=()=>setState({owner:'demo',view,options:demoOptions().filter(o=>o.kind===fixed)})
      read()
      window.addEventListener('storage',read)
      return ()=>window.removeEventListener('storage',read)
    }
    if(!owner) return
    let current:AbortController
    function refresh() {
      if(!owner) return
      current?.abort()
      const controller=current=new AbortController()
      fetch('/api/account/providers?view='+view,{signal:controller.signal,cache:'no-store'}).then(async response=>{
        if(!response.ok) throw new Error()
        const {options}=await response.json()
        if(!controller.signal.aborted) setState({owner,view,options})
      }).catch(()=>{if(!controller.signal.aborted) setState({owner,view,options:[],error:'Could not check connected providers.'})})
    }
    refresh()
    window.addEventListener('focus',refresh)
    window.addEventListener('online',refresh)
    const timer=setInterval(refresh,60000)
    return ()=>{current?.abort();clearInterval(timer);window.removeEventListener('focus',refresh);window.removeEventListener('online',refresh)}
  },[active,owner,demo,example,view,fixed])
  // Re-rank immediately when an offer expires, even with no typing or focus event.
  const [tick,setTick]=useState(0)
  useEffect(()=>{
    if(!active || example)return
    const now=Date.now()
    const deadlines=(state?.options??[]).map(o=>Math.min(o.expires,o.checked+86400000))
    if(studioQuote)deadlines.push(studioQuote.expires)
    const next=Math.min(...deadlines.filter(time=>time>now))
    if(!Number.isFinite(next))return
    const timer=setTimeout(()=>setTick(n=>n+1),Math.min(next-now+1,86400000))
    return ()=>clearTimeout(timer)
  },[active,example,state,studioQuote?.expires,tick])
  function decide(prompt:string,providers=scope.providers,previous?:PreviousRoute):Decision|undefined {
    if(!active) return
    if(!example && isPending) return {detail:'Checking providers…'}
    const reference=studioQuote && scope.model===studioQuote.model && providers?.includes('Esquisse') && studioQuote.expires>Date.now()?studioQuote:undefined
    if(!example && !demo && !owner) return reference
      ?chooseRoute([reference],priority,fixed,prompt,primary,Date.now(),{...scope,providers})
      :{detail:'Sign in to route through your connected providers.'}
    const source=demo?'demo':owner
    if(!example && (!state || state.owner!==source || state.view!==view)) return {detail:'Checking providers…'}
    const simulated=demo || example
    let options=example?demoOptions(true).filter(o=>o.kind===fixed):state?.options??[]
    if(reference && !simulated)options=[reference,...options.filter(option=>option.provider!=='Esquisse')]
    if(!options.length && fixed==='models') return {detail:state?.error || 'Connect OpenRouter to compare language models.'}
    if(!options.length) return {detail:demo?'Connect a sample provider or try a demo.':state?.error || 'Connect a provider or refresh its balance.'}
    // Specialist tools have no comparable rates in the current price panel.
    // Reuse the Studio demo units only in the explicitly simulated experience.
    if(scope.operation && !['edit','create'].includes(scope.operation)) {
      if(!simulated)return {detail:'No comparable '+scope.operation+' rates yet. Select Esquisse alone to use the studio.'}
      options=options.filter(o=>o.kind===fixed && o.provider==='fal').slice(0,1).map(o=>({
        ...o,model:scope.model || scope.operation!,unit:'1 '+scope.operation+' sample',latencyMs:undefined,
        price:fixed==='audio' ? .16 : fixed==='image' ? .08 : .8,quality:null
      }))
      if(example && options[0])options.push({...options[0],provider:'Esquisse',price:options[0].price*1.3})
    }
    const choice=chooseRoute(options,priority,fixed,prompt,primary,Date.now(),{...scope,providers},previous)
    return simulated?{...choice,demo:true,detail:'Demo · '+choice.detail}:choice
  }
  return {decide,example,tryExample,owner}
}

const glyphs={
  auto:<path d="m10 3 2.4 6.6L19 12l-6.6 2.4L10 21l-2.4-6.6L1 12l6.6-2.4L10 3Zm9-2v6m-3-3h6"/>,
  speed:<path d="M13.5 2 4 14h7l-.5 8L20 9h-7l.5-7Z"/>,
  cost:<><ellipse cx="9" cy="6" rx="6.5" ry="3"/><path d="M2.5 6v8c0 1.5 2 2.7 4.5 3M2.5 10c0 1.5 2.5 2.8 5.5 3m7.5-7v2"/><circle cx="15.5" cy="15.5" r="6"/><path d="M13.5 15.5h4"/></>,
  quality:<path d="M2 9l4.5-6h11L22 9 12 21 2 9Zm0 0h20M12 3 8.5 9 12 21l3.5-12L12 3Z"/>,
}

export function RoutingIcon({name}:{name:keyof typeof glyphs}){
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{glyphs[name]}</svg>
}

export function RoutingChoice({priority,change}:{priority:Priority;change:(priority:Priority)=>void}) {
  const ui=useCopy()
  const name=useId()
  return <div className="routing-choices" role="radiogroup" aria-label={ui("Provider routing")}>
    {(Object.keys(priorities) as Priority[]).map(id=><label key={id} title={priorities[id]} data-route={id}>
      <input type="radio" name={name} aria-label={priorities[id]} checked={priority===id} onChange={()=>change(id)}/>
      <RoutingIcon name={id}/>
      <span>{priorities[id]}</span>
    </label>)}
  </div>
}
