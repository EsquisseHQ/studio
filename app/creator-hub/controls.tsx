'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { SearchIcon } from '../studio-search'
import { AccountIcon } from '../account-icon'
import { type Guide, guides, guideUrl, home, markdown, topics } from './guides'

const sections = [
  [home,'Help Center'], ['/creator-hub/blog','Blog'],
  ['/creator-hub/changelog','Changelog'], ['/creator-hub/customer-stories','Customer Stories'],
]

export function HubBar() {
  const path = usePathname()
  const dialog = useRef<HTMLDialogElement>(null)
  return <div className="hc-bar">
    <a className="hc-brand" href={home}>Creator <span>Hub</span></a>
    <nav aria-label="Creator Hub">{sections.map(([url,label])=>
      <a key={url} href={url} aria-current={path.startsWith(url)?'page':undefined}>{label}</a>)}</nav>
    <button className="hc-icon" aria-label="Search Creator Hub" onClick={()=>dialog.current?.showModal()}><SearchIcon/></button>
    <dialog aria-label="Search Creator Hub" ref={dialog} onClick={e=>{if(e.target===dialog.current) dialog.current.close()}}>
      <div><button className="hc-icon" aria-label="Close search" onClick={()=>dialog.current?.close()}>×</button>
        <h2>Search Creator Hub</h2>
        <HelpSearch modal/>
      </div>
    </dialog>
  </div>
}

function normalize(text:string) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
}

const stop = new Set('is it a the to how do can i my in for what where on of an with and or does you me de du le la les des ma mon mes ou un une sur est comment je'.split(' '))
function search(query:string) {
  const words = normalize(query).split(/[^a-z0-9]+/).filter(w=>w && !stop.has(w))
  return guides.map(g=>{
    const lead = normalize(g.title+' '+topics[g.topic][0])
    const body = normalize(g.summary+' '+g.sections.flat().join(' '))
    const keywords = normalize(g.keywords)
    const score = words.reduce((n,w)=>n+(lead.includes(w)?5:keywords.includes(w)?4:body.includes(w)?1:0),0)
    return {g,score}
  }).filter(item=>item.score).sort((a,b)=>b.score-a.score).slice(0,6).map(item=>item.g)
}

export function HelpSearch({modal=false}:{modal?:boolean}) {
  const id = useId()
  const field = useRef<HTMLInputElement>(null)
  const [query,setQuery] = useState('')
  const [ask,setAsk] = useState(false)
  const [open,setOpen] = useState(false)
  const [index,setIndex] = useState(0)
  const results = search(query)
  const show = open && !!query.trim()
  const first = results[0]
  function mode(value:boolean) {
    setAsk(value)
    setOpen(false)
    setIndex(0)
    field.current?.focus()
  }
  return <form className="hc-search" role="search" onSubmit={e=>{
    e.preventDefault()
    if (!ask && results[index]) window.location.assign(guideUrl(results[index]))
    else setOpen(true)
  }} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)) setOpen(false)}}
    onKeyDown={e=>{if(e.key==='Escape' && show) {e.preventDefault();setOpen(false);field.current?.focus()}}}>
    <div className="hc-box">
      <input ref={field} autoFocus={modal} type="text" aria-label={ask?'Ask AI':'Search help articles'}
        role="combobox" aria-expanded={show} aria-controls={show?id:undefined} autoComplete="off"
        aria-activedescendant={show && !ask && first?id+'-'+index:undefined}
        placeholder={ask?'Ask a question about Esquisse…':'Search billing, models, account...'}
        value={query} onChange={e=>{setQuery(e.target.value); setIndex(0); setOpen(!ask)}}
        onFocus={()=>{if(!ask)setOpen(true)}} onKeyDown={e=>{
          if(ask || !results.length || !['ArrowUp','ArrowDown'].includes(e.key))return
          e.preventDefault()
          setOpen(true)
          const next=(index+(e.key==='ArrowDown'?1:-1)+results.length)%results.length
          setIndex(next)
          document.getElementById(id+'-'+next)?.scrollIntoView({block:'nearest'})
        }}/>
      <div className="hc-actions">
        <div className="hc-modes">
          <button type="button" aria-pressed={!ask} onClick={()=>mode(false)}><SearchIcon/> Search</button>
          <button type="button" aria-pressed={ask} onClick={()=>mode(true)}><AccountIcon name="sparkle"/> Ask AI</button>
        </div>
        <button className="hc-icon hc-submit" aria-label={ask?'Find answer':'Search articles'} disabled={!query.trim()}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M12 21V4m-7 7 7-7 7 7"/></svg>
        </button>
      </div>
    </div>
    {ask && <p className="hc-preview">Preview · Local guide excerpts only. No AI model connected.</p>}
    {show && <div className="hc-results" id={id} role={ask?'region':'listbox'} aria-label="Help results">
      {!first ? <p>No matching guides. Try “billing”, “API keys” or “video”.</p> :
        ask ? <div aria-live="polite">
          <strong>{first.title}</strong>
          {first.sections.map(([heading,text])=><p key={heading}>{text}</p>)}
          <a href={guideUrl(first)}>Read the guide →</a>
        </div> : results.map((g,i)=>
          <a role="option" key={g.slug} id={id+'-'+i} href={guideUrl(g)} aria-selected={i===index}>
            {g.title}<small>{topics[g.topic][0]}</small>
          </a>)}
    </div>}
  </form>
}

export function Popular({children}:{children:React.ReactNode}) {
  const rail = useRef<HTMLDivElement>(null)
  const [bounds,setBounds] = useState({start:true,end:false})
  useEffect(()=>{
    const el = rail.current!
    function sync(){
      setBounds({start:el.scrollLeft<2,end:el.scrollLeft+el.clientWidth>=el.scrollWidth-2})
    }
    const observer = new ResizeObserver(sync)
    observer.observe(el)
    el.addEventListener('scroll',sync)
    return ()=>{observer.disconnect();el.removeEventListener('scroll',sync)}
  },[])
  function slide(direction:number) {
    const el = rail.current!
    const step = el.children[1].getBoundingClientRect().left-el.children[0].getBoundingClientRect().left
    el.scrollBy({left:step*direction})
  }
  return <section aria-label="Popular topics" className="hc-popular">
    <div className="hc-heading"><h2 className="hc-metal">Popular topics</h2>
      <button className="hc-icon" aria-label="Previous topic" disabled={bounds.start} onClick={()=>slide(-1)}><AccountIcon name="chevron"/></button>
      <button className="hc-icon" aria-label="Next topic" disabled={bounds.end} onClick={()=>slide(1)}><AccountIcon name="chevron"/></button>
    </div>
    <div ref={rail} className="hc-rail">{children}</div>
  </section>
}

export function CopyPage({guide}:{guide:Guide}) {
  const [status,setStatus] = useState('')
  const details = useRef<HTMLDetailsElement>(null)
  async function copy(link:boolean) {
    details.current!.open = false
    const origin=window.location.origin
    try {
      await navigator.clipboard.writeText(link?origin+guideUrl(guide):markdown(guide,origin))
      setStatus(link?'Link copied':'Copied')
    } catch {setStatus('Copy failed')}
    window.setTimeout(()=>setStatus(''),2400)
  }
  return <div className="hc-copy">
    <button aria-live="polite" onClick={()=>copy(false)}>{status || 'Copy page'}</button>
    <details ref={details} onKeyDown={e=>{if(e.key==='Escape')details.current!.open=false}}>
      <summary aria-label="More article formats"><AccountIcon name="chevron"/></summary>
      <div><button onClick={()=>copy(true)}>Copy link</button>
        <a href={guideUrl(guide)+'/markdown'}>View Markdown</a>
      </div>
    </details>
  </div>
}
