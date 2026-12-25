'use client'

import { useEffect, useState } from 'react'
import { applyPalette, backgrounds, colors, inks } from './appearance-palette'
import { defaultOrder, orderedSections } from './navigation-sections'
export { colors } from './appearance-palette'

export const defaultLook = {
  accent:'violet', surface:'graphite', ink:'auto', layout:'studio', navigation:'top',
  density:'normal', corners:'original', typeface:'instrument', order:defaultOrder, railMode:'labels', rightMode:'icons', topMode:'labels', dockMode:'labels',
}
export type Look = typeof defaultLook
export function navigationMode(edge:string) {
  switch(edge) {
    case 'side': return 'railMode'
    case 'right': return 'rightMode'
    case 'dock': return 'dockMode'
    default: return 'topMode'
  }
}
export const lookKeys = Object.keys(defaultLook) as (keyof Look)[]
const prefix='esquisse.profile.'
const appearanceKey=prefix+'appearance.v1'
const allowed:Record<keyof Look,string[]> = {
  accent:Object.keys(colors), surface:Object.keys(backgrounds), ink:['auto',...Object.keys(inks)], layout:['studio','focused'],
  navigation:['top','dock','side','right'], density:['compact','normal','roomy'],
  corners:['sharp','original','round'], typeface:['instrument','system','serif','geist','manrope','space','dm','plex','playfair'],
  order:[defaultOrder],railMode:['labels','icons'],rightMode:['labels','icons'],topMode:['labels','icons'],dockMode:['labels','icons'],
}

function valid(key:keyof Look,value:unknown):value is string {
  if(typeof value!=='string')return false
  if(allowed[key].includes(value))return true
  if(key==='order')return value===normalizeOrder(value)
  if(key==='accent'||key==='surface'||key==='ink')return /^#[0-9a-f]{6}$/i.test(value)
  if(!/^(0|[1-9]\d{0,3})$/.test(value))return false
  if(key==='layout')return +value>=960 && +value<=1800 && +value%20===0
  return key==='corners' && +value<=36
}
function normalizeOrder(value:string) {
  return orderedSections(value).map(([href])=>href).join(',')
}
export function normalizeLook(value:unknown):Look|null {
  if(!value||typeof value!=='object')return null
  const old=value as Partial<Look>
  const next={...old,ink:old.ink??defaultLook.ink,order:typeof old.order==='string'?normalizeOrder(old.order):defaultOrder,
    topMode:old.topMode??defaultLook.topMode,dockMode:old.dockMode??defaultLook.dockMode,
    railMode:old.railMode??defaultLook.railMode,rightMode:old.rightMode??defaultLook.rightMode}
  return isLook(next)?next:null
}
export function isLook(value:unknown):value is Look {
  return !!value && typeof value==='object' && lookKeys.every(k=>valid(k,(value as Look)[k]))
}
export function sameLook(a:Look,b:Look) {
  return lookKeys.every(key=>a[key]===b[key])
}

// The previous toggle hid the entire bar. Migrate only the current preferences,
// never individual named layouts, and only until the new modes have been saved.
function migrateFolded(look:Look) {
  for (const edge of allowed.navigation) {
    if (localStorage.getItem('esquisse.navigation.folded.'+edge)==='1') look[navigationMode(edge)]='icons'
  }
  return look
}

function read() {
  const raw=localStorage.getItem(appearanceKey)
  if(raw!==null) {
    try {
      const stored=JSON.parse(raw)
      const current=normalizeLook(stored)
      if(current)return stored.topMode===undefined ? migrateFolded(current) : current
    } catch { /* Recover the last valid legacy settings below. */ }
  }
  const look={...defaultLook}
  for (const key of lookKeys) {
    const value=localStorage.getItem(prefix+key)
    if(valid(key,value))look[key]=value
  }
  return migrateFolded(look)
}

function apply(look:Look) {
  const root=document.documentElement
  for(const key of lookKeys) if(key!=='order')root.dataset[key]=look[key]
  applyPalette(root,look)
  const radius=Number(look.corners)
  const customRadius=Number.isInteger(radius)&&radius>=0&&radius<=36
  root.style.setProperty('--look-radius',customRadius?radius+'px':'')
  if(customRadius) root.dataset.corners='custom'
  const width=Number(look.layout)
  const customWidth=Number.isInteger(width)&&width>=960&&width<=1800
  root.style.setProperty('--look-width',customWidth?width+'px':'')
  if(customWidth) root.dataset.layout='custom'
}

export function useAppearance() {
  const [look,setLook]=useState(defaultLook)
  const [failed,setFailed]=useState(false)
  const [initial,setInitial]=useState<Look|null>(null)
  useEffect(()=>{
    function sync(event?:StorageEvent) {
      if(event?.key && event.key!==appearanceKey)return
      try {
        const next=read()
        apply(next)
        setLook(next)
        setInitial(previous=>previous??next)
        setFailed(false)
      } catch {setFailed(true)}
    }
    sync()
    window.addEventListener('storage',sync)
    return ()=>window.removeEventListener('storage',sync)
  },[])
  function save(patch:Partial<Look>) {
    try {
      // Apply a complete preset in one write, even if the storage quota runs out.
      const next={...read(),...patch}
      if(!isLook(next)){setFailed(true);return false}
      localStorage.setItem(appearanceKey,JSON.stringify(next))
      apply(next)
      setLook(next)
      setFailed(false)
      return true
    } catch {setFailed(true); return false}
  }
  return {look,save,failed,ready:initial!==null,initial:initial??defaultLook}
}
