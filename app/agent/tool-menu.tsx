'use client'
import { useCopy } from '../i18n'

import { useId, useLayoutEffect, useRef, type ReactNode, type ComponentProps } from 'react'
import { VideoIcon } from '../video/video-media'

type Props = {
  title:string; label:string; icon:ComponentProps<typeof VideoIcon>['name']
  variant:'project'|'skills'|'connectors'|'category'|'sort'|'create'|'library'; children:(close:()=>void)=>ReactNode
  onOpen?:()=>void
}

export function ToolMenu({title,label,icon,variant,children,onOpen}:Props) {
  const ui=useCopy()
  const id=useId()
  const trigger=useRef<HTMLButtonElement>(null)
  const panel=useRef<HTMLDivElement>(null)
  const filter=variant==='category' || variant==='sort'
  const library=variant==='library'
  useLayoutEffect(()=>{
    const button=trigger.current!
    const menu=panel.current!
    const toolbar=button.parentElement!
    const viewport=window.visualViewport
    function position() {
      const rect=button.getBoundingClientRect()
      const align=variant==='skills' ? toolbar.getBoundingClientRect() : rect
      const left=viewport?.offsetLeft ?? 0
      const top=viewport?.offsetTop ?? 0
      const width=viewport?.width ?? document.documentElement.clientWidth
      const height=viewport?.height ?? window.innerHeight
      const gap=4, edge=8
      const below=top+height-rect.bottom-gap-edge
      const above=rect.top-top-gap-edge
      const openAbove=below<(variant==='library'?340:140) && above>below
      if(variant==='skills') menu.style.setProperty('--menu-width',align.width+'px')
      menu.style.maxWidth=Math.max(0,width-2*edge)+'px'
      menu.style.setProperty('--menu-left',filter || variant==='create'?`calc(${align.right}px - var(--menu-width))`:align.left+'px')
      menu.style.setProperty('--viewport-left',left+edge+'px')
      menu.style.setProperty('--viewport-right',left+width-edge+'px')
      menu.style.top=openAbove?'auto':rect.bottom+gap+'px'
      menu.style.bottom=openAbove?window.innerHeight-rect.top+gap+'px':'auto'
      menu.style.maxHeight=Math.max(0,Math.min(360,openAbove?above:below))+'px'
    }
    const observer=new ResizeObserver(position)
    function stop() {
      observer.disconnect()
      window.removeEventListener('resize',position)
      window.removeEventListener('scroll',position,true)
      viewport?.removeEventListener('resize',position)
      viewport?.removeEventListener('scroll',position)
    }
    function toggle(event:ToggleEvent) {
      if(event.newState==='closed') {stop(); return}
      position()
      observer.observe(toolbar)
      observer.observe(button)
      window.addEventListener('resize',position)
      window.addEventListener('scroll',position,true)
      viewport?.addEventListener('resize',position)
      viewport?.addEventListener('scroll',position)
    }
    menu.addEventListener('beforetoggle',toggle)
    return ()=>{stop();menu.removeEventListener('beforetoggle',toggle)}
  },[variant,filter])
  return <>
    <button ref={trigger} className={library?'pg-library-tool':variant==='create'?'sk-create':'regie-tool-'+variant} type="button" title={title}
      aria-label={library?title:undefined} aria-haspopup={library?'menu':'dialog'} popoverTarget={id}>
      <VideoIcon name={icon}/>{!library && <span>{ui(label)}</span>}
      {filter && <VideoIcon name="arrow"/>}
    </button>
    <div id={id} ref={panel} role={library?'menu':'dialog'} aria-label={title} popover="auto"
      onKeyDown={event=>{
        if(!library) return
        if(event.key==='Escape') {event.stopPropagation(); return}
        const items=Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'))
        if(!items.length) return
        const index=items.indexOf(document.activeElement as HTMLButtonElement)
        const next=event.key==='ArrowDown'?index+1:event.key==='ArrowUp'?index-1:event.key==='Home'?0:event.key==='End'?items.length-1:null
        if(next===null) return
        event.preventDefault()
        items[(next+items.length)%items.length].focus()
      }}
      className={'regie-tool-menu regie-menu-'+variant} onToggle={event=>{
        if(event.newState==='open') {
          onOpen?.()
          const target=variant==='sort'?'button[aria-pressed=true]':'input,button'
          panel.current?.querySelector<HTMLElement>(target)?.focus({preventScroll:true})
        }
      }}>
      {children(()=>{
        panel.current?.hidePopover()
        if(filter || library) trigger.current?.focus({preventScroll:true})
      })}
    </div>
  </>
}

export function ToolSearch({label,value,change}:{label:string; value:string; change:(value:string)=>void}) {
  return <label className="regie-tool-search">
    <input type="search" aria-label={label} placeholder={label} value={value} onChange={event=>change(event.target.value)}/>
  </label>
}
