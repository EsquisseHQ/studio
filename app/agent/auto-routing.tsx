'use client'

import { useEffect, useState } from 'react'
import { authClient } from '../../lib/auth-client'
import { demoOptions } from '../../lib/provider-demo'
import { chooseRoute, priorities, tasks, type Priority, type Task, type RouteOption, type Decision } from '../../lib/regie-routing'

export function useRouting(enabled:boolean,priority:Priority,primary:string) {
  const {data,isPending,error}=authClient.useSession()
  const demo=!data && error?.status===503
  const owner=data?.user.id
  const [task,setTask]=useState<Task>('auto')
  const [state,setState]=useState<{owner:string;options:RouteOption[];error?:string}>()
  const active=enabled && priority!=='manual'
  useEffect(()=>{
    if(!active) return
    if(demo) {
      const read=()=>setState({owner:'demo',options:demoOptions()})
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
      fetch('/api/account/providers?view=regie',{signal:controller.signal,cache:'no-store'}).then(async response=>{
        if(!response.ok) throw new Error()
        const {options}=await response.json()
        if(!controller.signal.aborted) setState({owner,options})
      }).catch(()=>{if(!controller.signal.aborted) setState({owner,options:[],error:'Could not check connected providers.'})})
    }
    refresh()
    window.addEventListener('focus',refresh)
    const timer=setInterval(refresh,60000)
    return ()=>{current?.abort();clearInterval(timer);window.removeEventListener('focus',refresh)}
  },[active,owner,demo])
  function decide(prompt:string):Decision|undefined {
    if(!active) return
    if(demo) {
      if(state?.owner!=='demo' || !state.options.length) return {detail:'Public demo · Connect a sample provider to try automatic routing.'}
      const choice=chooseRoute(state.options,priority,task,prompt,primary)
      return {...choice,detail:'Demo · '+choice.detail}
    }
    if(isPending || (owner && state?.owner!==owner)) return {detail:'Checking providers…'}
    if(!owner) return {detail:'Sign in and connect a provider to preview routing.'}
    if(!state?.options.length) return {detail:state?.error || 'Connect a funded provider or refresh its balance.'}
    return chooseRoute(state.options,priority,task,prompt,primary)
  }
  return {decide,task,setTask}
}

export function RoutingChoice({priority,change}:{priority:Priority;change:(priority:Priority)=>void}) {
  return <label>Provider routing
    <select value={priority} onChange={event=>change(event.target.value as Priority)}>
      {Object.entries(priorities).map(([id,name])=><option key={id} value={id}>{name}</option>)}
    </select>
  </label>
}

export function RoutingMenu({priority,change,route,task,setTask}:{
  priority:Priority;change:(priority:Priority)=>void;route?:Decision;task:Task;setTask:(task:Task)=>void
}) {
  return <div className="rg-routing">
    <RoutingChoice priority={priority} change={change}/>
    {route && <>
      <label>Task<select value={task} onChange={event=>setTask(event.target.value as Task)}>
        {Object.entries(tasks).map(([id,name])=><option key={id} value={id}>{name}</option>)}
      </select></label>
      <small>{route.provider && <strong>{route.provider} · </strong>}{route.detail}</small>
      <small>Preview only · No charge</small>
    </>}
  </div>
}
