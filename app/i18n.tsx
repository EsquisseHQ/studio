'use client'

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useLanguage, type Language, translateLabel } from './language'

type Dictionary = Record<string,string>
type Copy = (english:string, french?:string)=>string
const catalogs = {
  fr:()=>import('./translations/fr.json'),
  es:()=>import('./translations/es.json'),
  de:()=>import('./translations/de.json'),
  ja:()=>import('./translations/ja.json'),
  ko:()=>import('./translations/ko.json'),
  'pt-BR':()=>import('./translations/pt-BR.json'),
  'zh-CN':()=>import('./translations/zh-CN.json'),
}
const CopyContext=createContext<Copy>(text=>text)

// Only pass product copy here. IDs, model names, prompts and user content stay verbatim.
export const useCopy=()=>useContext(CopyContext)
export function Label({text,count}:{text:string;count?:number}){
  const copy=useCopy()
  return <>{count===undefined?copy(text):copy(text).replace('{n}',String(count))}</>
}

export function CopyProvider({children}:{children:ReactNode}){
  const language=useLanguage()
  const [loaded,setLoaded]=useState<{language:Language;dict:Dictionary}>()
  useEffect(()=>{
    document.documentElement.lang=language
    if(language==='en')return
    let current=true
    catalogs[language]().then(module=>{
      if(current)setLoaded({language,dict:module.default})
    }).catch(()=>{if(current)setLoaded(undefined)})
    return ()=>{current=false}
  },[language])
  const copy=useMemo<Copy>(()=>{
    const dict=loaded?.language===language?loaded.dict:undefined
    return (english,french)=>{
      if(language==='en')return english
      if(language==='fr'&&french!==undefined)return french
      const key=english.trim()
      const translated=translateLabel(language,key)??(dict&&Object.hasOwn(dict,key)?dict[key]:undefined)
      return translated?english.replace(key,()=>translated):english
    }
  },[language,loaded])
  return <CopyContext.Provider value={copy}>{children}</CopyContext.Provider>
}
