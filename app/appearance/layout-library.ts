import { useEffect, useState } from 'react'
import { normalizeLook, type Look } from '../appearance-settings'

export const stylesKey='esquisse.saved-looks.v1'
export type Style={name:string,look:Look}
export function readStyles():Style[] {
  const list=JSON.parse(localStorage.getItem(stylesKey)??'[]')
  if(!Array.isArray(list))throw new Error('Invalid layout library')
  return list.map(item=>{
    const look=normalizeLook(item?.look)
    if(!look||typeof item.name!=='string'||!item.name.trim())throw new Error('Invalid layout')
    return {name:item.name,look}
  })
}

export function useLayoutLibrary() {
  const [styles,setStyles]=useState<Style[]>([])
  const [failed,setFailed]=useState(false)
  const [notice,setNotice]=useState('')
  useEffect(()=>{
    function load(event?:StorageEvent) {
      if(event?.key && event.key!==stylesKey)return
      try {
        setStyles(readStyles())
        setNotice('')
        setFailed(false)
      }catch{setFailed(true)}
    }
    load()
    window.addEventListener('storage',load)
    return ()=>window.removeEventListener('storage',load)
  },[])
  return {styles,setStyles,notice,setNotice,failed,setFailed}
}
