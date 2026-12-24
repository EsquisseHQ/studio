import { useCopy } from '../../i18n'
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { AccountIcon } from '../../account-icon'

type Choice<T>={value:T; label:string; lang?:string; icon?:ReactNode; detail?:string}

export function ChoiceMenu<T extends string>({label,value,options,change,icon}:{
  label:string; value:T; options:Choice<T>[]; change:(value:T)=>void; icon?:ReactNode
}) {
  const ui=useCopy()
  const id=useId()
  const trigger=useRef<HTMLButtonElement>(null)
  const menu=useRef<HTMLDivElement>(null)
  const [open,setOpen]=useState(false)
  const selected=options.find(option=>option.value===value)!

  useLayoutEffect(()=>{
    if(!open)return
    const button=trigger.current!
    const list=menu.current!
    function position(){
      const rect=button.getBoundingClientRect()
      if(rect.bottom<=0||rect.top>=innerHeight){setOpen(false);return}
      const below=innerHeight-rect.bottom-16
      const above=rect.top-16
      const up=below<list.scrollHeight+2 && above>below
      list.style.maxHeight=Math.max(0,up?above:below)+'px'
      list.style.left=Math.max(8,Math.min(rect.right-list.offsetWidth,document.documentElement.clientWidth-list.offsetWidth-8))+'px'
      list.style.top=(up?rect.top-list.offsetHeight-7:rect.bottom+7)+'px'
    }
    function dismiss(event:Event){
      if(!list.contains(event.target as Node)&&!button.contains(event.target as Node))setOpen(false)
    }
    position()
    const checked=list.querySelector<HTMLButtonElement>('[aria-checked=true]')
    checked?.focus({preventScroll:true})
    if(checked)list.scrollTop=checked.offsetTop-(list.clientHeight-checked.offsetHeight)/2
    document.addEventListener('pointerdown',dismiss)
    document.addEventListener('focusin',dismiss)
    window.addEventListener('resize',position)
    window.addEventListener('scroll',position,true)
    return ()=>{
      document.removeEventListener('pointerdown',dismiss)
      document.removeEventListener('focusin',dismiss)
      window.removeEventListener('resize',position)
      window.removeEventListener('scroll',position,true)
    }
  },[open])

  function close(){
    setOpen(false)
    trigger.current?.focus({preventScroll:true})
  }
  return <div className="ms-choice">
    <button type="button" ref={trigger} className="ms-choice-trigger"
      aria-label={label+' · '+selected.label} aria-controls={open?id:undefined} aria-haspopup="menu" aria-expanded={open}
      onClick={()=>setOpen(!open)}
      onKeyDown={event=>{
        if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();setOpen(true)}
      }}>
      {icon??selected.icon}<span lang={selected.lang}>{selected.label}</span><AccountIcon name="chevron"/>
    </button>
    {open&&<div id={id} role="menu" aria-label={label} ref={menu} className="ms-choice-list">
      {options.map(({value:code,label:name,lang,icon,detail},index)=>
        <button key={code} type="button" role="menuitemradio" lang={lang}
          aria-checked={code===value} tabIndex={-1}
          onClick={()=>{if(code!==value)change(code);close()}}
          onKeyDown={event=>{
            if(event.key==='Escape'){event.preventDefault();close();return}
            if(event.key==='Tab'){close();return}
            const count=options.length
            const next=({ArrowDown:(index+1)%count,ArrowUp:(index+count-1)%count,Home:0,End:count-1} as Record<string,number>)[event.key]
            if(next===undefined)return
            event.preventDefault()
            menu.current?.querySelectorAll('button')[next]?.focus()
          }}>
          {icon}<span>{ui(name)}</span>{detail&&<small>{detail}</small>}
          {code===value&&<AccountIcon name="check"/>}
        </button>)}
    </div>}
  </div>
}
