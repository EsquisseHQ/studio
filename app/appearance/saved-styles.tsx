'use client'

import { useEffect, useRef, useState } from 'react'
import { AccountIcon } from '../account-icon'
import { colors, isLook, sameLook, type Look } from '../appearance-settings'
import { translator, type Language } from '../language'

const stylesKey='esquisse.saved-looks.v1'
type Style={name:string,look:Look}
type Action='rename'|'update'|'remove'
const labels={rename:'Rename',update:'Replace with current settings',remove:'Remove style'} as const
const normalize=(name:string)=>name.trim().normalize('NFC').toLowerCase()

function readStyles():Style[] {
  const list=JSON.parse(localStorage.getItem(stylesKey)??'[]')
  if(!Array.isArray(list)||!list.every(s=>typeof s?.name==='string'&&s.name.trim()&&isLook(s.look))) {
    // Don't overwrite an unreadable library with a new, empty list.
    throw new Error('Invalid style library')
  }
  return list
}

export function SavedStyles({language,look,save}:{language:Language,look:Look,save:(look:Look)=>boolean}) {
  const t=translator(language)
  const [styles,setStyles]=useState<Style[]>([])
  const [name,setName]=useState('')
  const [edit,setEdit]=useState<{style:Style,action:Action,snapshot:Look}|null>(null)
  const [newName,setNewName]=useState('')
  const [failed,setFailed]=useState(false)
  const [notice,setNotice]=useState('')
  const dialog=useRef<HTMLDialogElement>(null)
  const duplicate=(value:string,except?:Style)=>styles.some(s=>s!==except&&normalize(s.name)===normalize(value))
  const conflict=edit&&(!styles.includes(edit.style)||(edit.action==='update'&&!sameLook(edit.snapshot,look)))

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
  useEffect(()=>{
    if(edit)dialog.current?.showModal()
  },[edit])
  useEffect(()=>{
    if(!notice)return
    const id=window.setTimeout(()=>setNotice(''),2700)
    return ()=>window.clearTimeout(id)
  },[notice])

  function commit(next:Style[],message:string) {
    try {
      const current=readStyles()
      if(JSON.stringify(styles)!==JSON.stringify(current)){
        setStyles(current)
        setNotice(t('Styles changed in another tab'))
        return
      }
      localStorage.setItem(stylesKey,JSON.stringify(next))
      setStyles(next)
      setNotice(message)
      setFailed(false)
      if(edit)dialog.current?.close()
      else setName('')
    } catch {setFailed(true)}
  }

  const invalidRename=edit?.action==='rename'&&(!newName.trim()||newName.trim()===edit.style.name||duplicate(newName,edit.style))
  const error=failed&&<span role="alert">{t('Could not save your settings.')}</span>
  return <section className="looks-saved">
    <h2>{t('My styles')}<span role="status">{notice}</span></h2>
    <form onSubmit={e=>{
      e.preventDefault()
      if(name.trim()&&!duplicate(name))commit([{name:name.trim(),look},...styles],t('Style saved'))
    }}>
      <input value={name} onChange={e=>setName(e.target.value)} maxLength={36} placeholder={t('Style name')} aria-label={t('Style name')} aria-invalid={duplicate(name)}/>
      <button disabled={!name.trim()||duplicate(name)}><AccountIcon name="save"/>{t('Save')}</button>
    </form>
    <p className="looks-local">{t('Changes apply across the site in this browser.')}</p>
    {duplicate(name)&&<span role="alert">{t('Name already used')}</span>}
    {!edit&&error}
    {styles.length>0&&<ul>{styles.map(style=><li key={style.name}>
      <button type="button" aria-pressed={sameLook(look,style.look)} onClick={()=>save(style.look)}>
        <i style={{backgroundColor:colors[style.look.accent]??style.look.accent}}/>{style.name}
        {sameLook(look,style.look)&&<AccountIcon name="check"/>}
      </button>
      {(['rename','update','remove'] as const).map(action=>
        <button key={action} type="button" title={t(labels[action])} aria-label={t(labels[action])+' '+style.name}
          disabled={action==='update'&&sameLook(look,style.look)}
          onClick={()=>{setNewName(style.name);setEdit({action,style,snapshot:look})}}>
          <AccountIcon name={action==='update'?'save':action}/>
        </button>
      )}
    </li>)}</ul>}
    <dialog ref={dialog} onClose={()=>setEdit(null)} aria-labelledby="style-action" aria-describedby="style-target">
      {edit&&<form onSubmit={e=>{
        e.preventDefault()
        if(conflict||invalidRename)return
        const {action,style}=edit
        if(action==='remove')commit(styles.filter(s=>s!==style),t('Style removed'))
        else {
          const updated=action==='rename'?{...style,name:newName.trim()}:{...style,look:edit.snapshot}
          commit(styles.map(s=>s===style?updated:s),t('Style saved'))
        }
      }}>
        <h3 id="style-action">{t(labels[edit.action])}</h3>
        <strong id="style-target">{edit.style.name}</strong>
        {edit.action==='rename'&&<>
          <input autoFocus aria-label={t('Style name')} maxLength={36} value={newName} onChange={e=>setNewName(e.target.value)} onFocus={e=>e.target.select()}/>
          {duplicate(newName,edit.style)&&<span role="alert">{t('Name already used')}</span>}
        </>}
        {conflict&&<span role="alert">{t('Styles changed in another tab')}</span>}
        {error}
        <footer>
          <button type="button" onClick={()=>dialog.current?.close()}>{t('Cancel')}</button>
          <button disabled={!!(conflict||invalidRename)} data-danger={edit.action==='remove'}>
            {t(edit.action==='remove'?'Remove style':edit.action==='rename'?'Rename':'Replace')}
          </button>
        </footer>
      </form>}
    </dialog>
  </section>
}
