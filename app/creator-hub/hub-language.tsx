'use client'

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useLanguage, type Language } from '../language'
import { localize, loadCatalog, type Catalog } from './localize'

const english=localize('en',{})
const Context=createContext(english)
export const useHub=()=>useContext(Context)

export function HubLanguage({children}:{children:ReactNode}){
  const language=useLanguage()
  const [loaded,setLoaded]=useState<{language:Language; catalog:Catalog}>()
  useEffect(()=>{
    if(language==='en')return
    let active=true
    loadCatalog(language).then(catalog=>{if(active)setLoaded({language,catalog})})
      .catch(()=>{if(active)setLoaded(undefined)})
    return ()=>{active=false}
  },[language])
  const value=useMemo(()=>language==='en'?english:localize(language,loaded?.language===language?loaded.catalog:{}),[language,loaded])
  return <Context.Provider value={value}>{children}</Context.Provider>
}
