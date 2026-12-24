import { Label } from '../../i18n'
import { Money } from '../../display-currency'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { CommunityIcon as Icon } from '../../community/icons'
import { month, type Entry } from './sample'

export function Copy({text,label='Copy',accessibleLabel=label}:{text:string;label?:string;accessibleLabel?:string}){
  const [status,set]=useState('')
  return <>
    <button className="pd-button" aria-label={accessibleLabel} onClick={async()=>{
      try{await navigator.clipboard.writeText(text);set('Copied');setTimeout(()=>set(''),1800)}
      catch{set('Manual')}
    }}><Icon name={status==='Copied'?'check':'copy'}/>{status==='Copied'?status:label}</button>
    {status==='Manual'&&<input readOnly aria-label="Select to copy" value={text} onFocus={e=>e.target.select()}/>}
  </>
}

export function Modal({title,close,children}:{title:string;close:()=>void;children:ReactNode}){
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const d=ref.current!
    d.showModal()
    return ()=>d.close()
  },[])
  return <dialog className="pd-dialog" ref={ref} aria-label={title} onCancel={close}
    onClick={e=>{if(e.target===ref.current)close()}}>
    <div><header><h2>{title}</h2><button aria-label="Close" onClick={close}><Icon name="close"/></button></header>
      {children}</div>
  </dialog>
}

export function Metric({name,value,detail}:{name:string;value:ReactNode;detail:string}){
  return <article className="pd-metric"><span>{name}</span><strong>{value}</strong><small>{detail}</small></article>
}
export function Breakdown({r}:{r:Entry}){
  const lines=[
    ['Revenue before tax',r.revenue],['Refunds',-r.refunds],['Provider',-r.provider],
    ['Payment fees',-r.payments],['Infrastructure',-r.infrastructure],['Direct support',-r.support],
    ['Profit before commission',r.profit],
    ['Eligible profit',r.eligible],['Your commission · '+r.rate+'%',r.commission],
    ['Esquisse keeps',r.retained]
  ] as const
  return <>
    <div className="pd-pair"><span>{r.product} · {month(r.period,true)}</span><Status value={r.status}/></div>
    {!!r.external&&<p><Label text="The provider billed"/> <Money cents={r.external}/> <Label text="separately. Esquisse revenue is the 12.5% service fee, rounded to the nearest cent."/></p>}
    <dl>{lines.map(([label,amount])=><div key={label}><dt>{label}</dt><dd><Money cents={amount}/></dd></div>)}</dl>
    <p><Label text="Only direct costs are deducted. General overhead and salaries are excluded. Negative profit earns zero. Corporate income tax is excluded."/></p>
    {r.refunds>0&&<p><Label text="This payment was fully refunded during review. Esquisse absorbs the remaining costs in this simulation."/></p>}
  </>
}
export function Status({value}:{value:string}){
  return <span className="pd-status" data-status={value}>{value}</span>
}

export function Pager({page,count,change,size=8}:{page:number;count:number;change:(n:number)=>void;size?:number}){
  if(count<=size)return null
  return <div className="pd-pager"><span>{page*size+1}–{Math.min(count,(page+1)*size)} <Label text="of"/> {count}</span>
    <button disabled={!page} aria-label="Previous page" onClick={()=>change(page-1)}><Icon name="left"/></button>
    <button disabled={(page+1)*size>=count} aria-label="Next page" onClick={()=>change(page+1)}><Icon name="right"/></button>
  </div>
}

export function exportCSV(rows:(number|string)[][],filename:string){
  const blob=new Blob([rows.map(row=>row.map(cell=>'"'+String(cell).replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv'})
  const link=document.createElement('a')
  link.download=filename
  link.href=URL.createObjectURL(blob)
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
