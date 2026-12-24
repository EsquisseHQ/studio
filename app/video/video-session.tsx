'use client'
import { useCopy } from '../i18n'

import Link from 'next/link'
import {createContext,useContext,useLayoutEffect,useState,type ReactNode} from 'react'
import {authClient} from '../../lib/auth-client'
import {VideoIcon} from './video-media'

const tabs=[
  ['create','Create Video','/video'],
  ['edit','Edit Video','/video/edit'],
  ['motion','Motion Control','/video?mode=motion']
] as const
type Tab=typeof tabs[number][0]
const Session=createContext<Map<string,unknown>|null>(null)

export function GenerationsButton({selected,show}:{selected:boolean;show:()=>void}){
  const ui=useCopy()
  return <button type="button" className="video-generations" aria-pressed={selected} onClick={show}>
    <VideoIcon name="folder"/>{ui("My generations")}
  </button>
}

export function VideoSession({children}:{children:ReactNode}){
  const session=authClient.useSession()
  if(session.isPending)return <main aria-busy="true"/>
  return <DraftStore key={session.data?.user.id??'guest'}>{children}</DraftStore>
}

function DraftStore({children}:{children:ReactNode}){
  const [values]=useState(()=>new Map<string,unknown>())
  return <Session.Provider value={values}>{children}</Session.Provider>
}

// Files stay in this layout's memory. Never cache object URLs, dialogs or in-flight requests.
export function useVideoState<T>(key:string,initial:T|(()=>T)){
  const values=useContext(Session)!
  const state=useState<T>(()=>values.has(key)?values.get(key) as T:
    typeof initial==='function'?(initial as ()=>T)():initial)
  const [value]=state
  useLayoutEffect(()=>{values.set(key,value)},[values,key,value])
  return state
}

export function VideoTabs({active,busy=false}:{active:Tab;busy?:boolean}){
  const ui=useCopy()
  const values=useContext(Session)!
  const editTool=active==='edit'?undefined:values.get('edit.tool')
  return <nav className="video-tabs" aria-label={ui("Video tools")} inert={busy}>
    {tabs.map(([id,label,href])=>{
      const current=id===active
      const target=id==='edit'&&typeof editTool==='string'?href+'?tool='+encodeURIComponent(editTool):href
      return <Link key={id} prefetch href={target} aria-current={current?'page':undefined}
        onClick={e=>{if(current&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey)e.preventDefault()}}>{ui(label)}</Link>
    })}
  </nav>
}
