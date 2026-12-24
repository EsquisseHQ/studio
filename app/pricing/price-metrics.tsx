import { useCopy } from '../i18n'
import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import { VideoIcon } from '../video/video-media'
import type { Category } from '../../lib/price-comparison'

const icons = {all:'grid',image:'photo',video:'film',audio:'audio',models:'box'} as const

export function CategoryIcon({category}:{category:Category|'all'}) {
  return <span aria-hidden="true" className="pc-category-icon" data-kind={category}><VideoIcon name={icons[category]}/></span>
}

const metrics = [
  ['Gross margin','The selling price before tax minus supplier cost, divided by the selling price.'],
  ['Markup','The selling price before tax minus supplier cost, divided by supplier cost.'],
  ['Net margin','Profit after all costs and taxes, divided by the selling price before tax. A dash means expenses are unavailable or the rate cannot be calculated.']
] as const

export function MarginHeaders({tokens=false}:{tokens?:boolean}) {
  const ui=useCopy()
  const id = useId()
  const [tip,setTip] = useState<{index:number;left:number;top:number}|null>(null)
  useEffect(()=>{
    if (!tip) return
    const hide = () => setTip(null)
    window.addEventListener('scroll',hide,true)
    window.addEventListener('resize',hide)
    return () => {
      window.removeEventListener('scroll',hide,true)
      window.removeEventListener('resize',hide)
    }
  },[tip])
  function show(index:number,button:HTMLButtonElement) {
    const box = button.getBoundingClientRect()
    const left = Math.max(12, Math.min(box.right-260, window.innerWidth-272))
    setTip({index,left,top:box.bottom>window.innerHeight-150 ? box.top-136 : box.bottom+8})
  }
  return metrics.map(([label, hint],index)=>
    <th key={label} scope="col" className={tokens ? undefined : 'pc-wide'} rowSpan={tokens ? 2 : 1}>
      <button type="button" className="pc-help" aria-describedby={tip?.index===index?id:undefined}
        onFocus={e=>show(index,e.currentTarget)} onMouseEnter={e=>show(index,e.currentTarget)}
        onClick={e=>show(index,e.currentTarget)} onBlur={()=>setTip(null)} onMouseLeave={()=>setTip(null)}
        onKeyDown={e=>{if(e.key==='Escape')setTip(null)}}>{ui(label)}</button>
      {tip?.index===index && createPortal(<div role="tooltip" className="pc-definition" id={id} style={{left:tip.left,top:tip.top}}>
        <strong>{ui(label)}</strong>{ui(hint)}
      </div>,document.body)}
    </th>)
}
