'use client'

import { useId, useLayoutEffect, useRef, type ReactNode, type ComponentProps } from 'react'
import { VideoIcon } from '../video/video-media'

type Props = {
  title:string; label:string; icon:ComponentProps<typeof VideoIcon>['name']
  variant:'project'|'skills'|'connectors'|'category'|'sort'; children:(close:()=>void)=>ReactNode
  onOpen?:()=>void
}

export function ToolMenu({title,label,icon,variant,children,onOpen}:Props) {
  const id=useId()
  const trigger=useRef<HTMLButtonElement>(null)
  const panel=useRef<HTMLDivElement>(null)
  const filter=variant==='category' || variant==='sort'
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
      const openAbove=below<140 && above>below
      if(variant==='skills') menu.style.setProperty('--menu-width',align.width+'px')
      menu.style.maxWidth=Math.max(0,width-2*edge)+'px'
      menu.style.setProperty('--menu-left',filter?`calc(${align.right}px - var(--menu-width))`:align.left+'px')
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
    <button ref={trigger} className={'regie-tool-'+variant} type="button" title={title} aria-haspopup="dialog" popoverTarget={id}>
      <VideoIcon name={icon}/><span>{label}</span>
      {filter && <VideoIcon name="arrow"/>}
    </button>
    <div id={id} ref={panel} role="dialog" aria-label={title} popover="auto"
      className={'regie-tool-menu regie-menu-'+variant} onToggle={event=>{
        if(event.newState==='open') {
          onOpen?.()
          const target=variant==='sort'?'button[aria-pressed=true]':'input,button'
          panel.current?.querySelector<HTMLElement>(target)?.focus({preventScroll:true})
        }
      }}>
      {children(()=>{
        panel.current?.hidePopover()
        if(filter) trigger.current?.focus({preventScroll:true})
      })}
    </div>
  </>
}

export function ToolSearch({label,value,change}:{label:string; value:string; change:(value:string)=>void}) {
  return <label className="regie-tool-search"><VideoIcon name="search"/>
    <input type="search" aria-label={label} placeholder={label} value={value} onChange={event=>change(event.target.value)}/>
  </label>
}
