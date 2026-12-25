import { useState, type PointerEvent } from 'react'
import { AccountIcon } from '../account-icon'
import { navigationMode, type Look } from '../appearance-settings'
import { translator, type Language } from '../language'
import { defaultOrder, icons, orderedSections } from '../navigation-sections'

type Props={language:Language,look:Look,save:(patch:Partial<Look>)=>boolean}

export function NavigationControls({language,look,save}:Props) {
  const t=translator(language)
  const links=orderedSections(look.order)
  const [selected,setSelected]=useState(links[0][0])
  const [drag,setDrag]=useState<{from:number,to:number,x:number,y:number}|null>(null)
  const current=links.findIndex(([href])=>href===selected)
  const mode=navigationMode(look.navigation)

  function move(from:number,to:number) {
    if(from===to||to<0||to>=links.length)return
    const order=links.map(([href])=>href)
    order.splice(to,0,...order.splice(from,1))
    save({order:order.join(',')})
  }
  function target(event:PointerEvent<HTMLButtonElement>) {
    const row=document.elementFromPoint(event.clientX,event.clientY)?.closest<HTMLElement>('[data-order-index]')
    return row?Number(row.dataset.orderIndex):-1
  }
  return <div className="nav-custom">
    <button type="button" className="nav-icons" role="switch" aria-checked={look[mode]==='icons'}
      onClick={()=>save({[mode]:look[mode]==='icons'?'labels':'icons'})}>
      <AccountIcon name="grid"/>{t('Icons only')}<i aria-hidden="true"/>
    </button>
    <details>
      <summary><span>{t('Section order')}</span><span className="order-preview" aria-hidden="true">
        {links.slice(0,4).map(([href])=><AccountIcon key={href} name={icons[href]}/>)}
      </span></summary>
      <p id="reorder-help">{t('Drag or use the arrow keys to reorder.')}</p>
      <ol>
        {links.map(([href,label],index)=><li key={href}>
          <button type="button" data-order-index={index} aria-pressed={href===selected}
            data-drag={drag?.from===index?'source':drag?.to===index?'target':undefined}
            aria-describedby="reorder-help" onFocus={()=>setSelected(href)}
            onClick={()=>setSelected(href)}
            onPointerDown={event=>{
              if(event.button!==0||!event.isPrimary)return
              event.currentTarget.setPointerCapture(event.pointerId)
              setSelected(href)
              setDrag({from:index,to:index,x:event.clientX,y:event.clientY})
            }}
            onPointerMove={event=>{
              if(drag&&event.currentTarget.hasPointerCapture(event.pointerId)){
                const to=target(event)
                setDrag({...drag,to,x:event.clientX,y:event.clientY})
              }
            }}
            onPointerUp={event=>{
              if(drag&&event.currentTarget.hasPointerCapture(event.pointerId))move(drag.from,target(event))
              setDrag(null)
            }}
            onLostPointerCapture={()=>setDrag(null)}
            onKeyDown={event=>{
              if(event.key==='Escape'){setDrag(null);return}
              const delta=({ArrowUp:-2,ArrowDown:2,ArrowLeft:-1,ArrowRight:1} as Record<string,number>)[event.key]
              if(!delta)return
              event.preventDefault()
              move(index,index+delta)
              requestAnimationFrame(()=>document.querySelector<HTMLButtonElement>('.nav-custom [aria-pressed=true]')?.focus())
            }}>
            <i aria-hidden="true"/><AccountIcon name={icons[href]}/>{t(label)}
          </button>
        </li>)}
      </ol>
      {drag&&drag.to!==drag.from&&<span className="order-drag" aria-hidden="true" style={{left:drag.x,top:drag.y}}>
        <AccountIcon name={icons[links[drag.from][0]]}/>{t(links[drag.from][1])}
      </span>}
      <div className="order-tools">
        <span aria-live="polite">{t(links[current][1])} · {current+1}/{links.length}</span>
        <button type="button" disabled={current===0} aria-label={t('Move earlier')} title={t('Move earlier')} onClick={()=>move(current,current-1)}>←</button>
        <button type="button" disabled={current===links.length-1} aria-label={t('Move later')} title={t('Move later')} onClick={()=>move(current,current+1)}>→</button>
        <button type="button" disabled={look.order===defaultOrder} onClick={()=>save({order:defaultOrder})}>{t('Reset order')}</button>
      </div>
    </details>
  </div>
}
