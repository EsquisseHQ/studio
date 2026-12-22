import { useId, useLayoutEffect, useRef, useState } from 'react'
import { AccountIcon } from './account-icon'
import { type Language, languages, languageCodes, translator } from './language'

export function Flag({code}:{code:Language}) {
  return <span aria-hidden="true" className="lang-flag" data-flag={code}>
    {code==='en' && <svg viewBox="0 0 20 20"><path fill="#374674" d="M0 0h11v11H0z"/>
      {[2,4,6,8,10].map(y=><path key={y} stroke="white" strokeWidth=".8" strokeDasharray=".8 1.4" d={'M1 '+y+'h9'}/>)}</svg>}
    {code==='es' && <svg viewBox="0 0 20 20"><path fill="#9d1929" d="M5 8h4v4l-2 1-2-1zM4 7h6v1H4z"/><path stroke="white" d="M7 8v4M5 10h4"/></svg>}
    {code==='ko' && <svg viewBox="0 0 20 20">
      <g transform="rotate(32 10 10)"><circle cx="10" cy="10" r="5" fill="#ca243e"/>
        <path fill="#164685" d="M5 10a2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 1 5 0 5 5 0 0 1-10 0"/></g>
      {[32,148,212,328].map(a=><path key={a} transform={'rotate('+a+' 10 10)'} stroke="#19191d" strokeWidth=".9" d="M1 7.5v5M2.5 7.5v5M4 7.5v5"/>)}
    </svg>}
    {code==='zh-CN' && <svg viewBox="0 0 20 20" fill="#ffdf29"><path d="m6 3 .9 2.6h2.7L7.4 7.2l.8 2.7L6 8.3 3.8 10l.8-2.8-2.2-1.6h2.7z"/>
      <path d="M10 2h1v1h-1zm2 2h1v1h-1zm0 3h1v1h-1zm-2 2h1v1h-1z"/></svg>}
    {code==='pt-BR' && <svg viewBox="0 0 20 20"><path fill="#ffda25" d="M0 10 10 3l10 7-10 7z"/><circle fill="#243d91" cx="10" cy="10" r="4.3"/><path fill="none" stroke="white" d="M6 9q5-1 8 3"/></svg>}
  </span>
}

export function LanguagePicker({language,change}:{language:Language,change:(next:Language)=>boolean}) {
  const [open,setOpen]=useState(false)
  const trigger=useRef<HTMLButtonElement>(null)
  const popup=useRef<HTMLDivElement>(null)
  const group=useId()
  const label=translator(language)('Language')
  const selected=languageCodes.indexOf(language)

  useLayoutEffect(()=>{
    if(!open)return
    const button=trigger.current!
    const list=popup.current!
    const panel=button.closest('.account-panel')!
    function position(){
      const anchor=button.getBoundingClientRect()
      const box=panel.getBoundingClientRect()
      const beside=box.left>=list.offsetWidth+10
      const x=beside ? box.left-list.offsetWidth-2 : box.right-list.offsetWidth-6
      const y=beside ? anchor.top : anchor.top-list.offsetHeight-4
      list.style.left=Math.max(8,x)+'px'
      list.style.top=Math.max(8,Math.min(y,window.innerHeight-list.offsetHeight-8))+'px'
    }
    function outside(e:PointerEvent){
      if(!button.contains(e.target as Node) && !list.contains(e.target as Node)) setOpen(false)
    }
    position()
    list.querySelector<HTMLButtonElement>('[aria-checked=true]')?.focus({preventScroll:true})
    window.addEventListener('resize',position)
    panel.addEventListener('scroll',position)
    document.addEventListener('pointerdown',outside)
    return ()=>{
      window.removeEventListener('resize',position)
      panel.removeEventListener('scroll',position)
      document.removeEventListener('pointerdown',outside)
    }
  },[open])

  function close(){
    trigger.current?.focus({preventScroll:true})
    setOpen(false)
  }
  return <div className="lang-picker" onBlur={e=>{
    if(e.relatedTarget && !e.currentTarget.contains(e.relatedTarget))setOpen(false)
  }} onKeyDownCapture={e=>{
    if(open && e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}
  }}>
    <button className="account-language" type="button" ref={trigger} aria-haspopup="menu" aria-expanded={open}
      aria-controls={open?group:undefined} onClick={()=>setOpen(!open)}
      onKeyDown={e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();setOpen(true)}}}>
      <AccountIcon name="language"/>{label}
      <span>{languages[language]}<AccountIcon name="chevron"/></span>
    </button>
    {open && <div ref={popup} className="lang-list" role="menu" id={group} aria-label={label}>
      {languageCodes.map((code,index)=><button type="button" key={code} role="menuitemradio" lang={code}
        aria-checked={code===language} tabIndex={index===selected?0:-1}
        onKeyDown={e=>{
          const count=languageCodes.length
          const next=({ArrowDown:(index+1)%count,ArrowUp:(index+count-1)%count,Home:0,End:count-1} as Record<string,number>)[e.key]
          if(next===undefined)return
          e.preventDefault()
          popup.current?.querySelectorAll('button')[next]?.focus()
        }}
        onClick={()=>{if(change(code))close()}}>
        <Flag code={code}/>{languages[code]}{code===language && <AccountIcon name="check"/>}
      </button>)}
    </div>}
  </div>
}
