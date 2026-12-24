'use client'
import { useCopy } from '../../i18n'

import { Money } from '../../display-currency'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from './api-icon'
import { CatalogPrice } from './catalog-card'
import { TopUp } from './credit-preview'
import { categories, entries, providerMarks } from './explorer-data'

const menu = [
  {id:'dashboard', label:'Dashboard', href:'/more/api', icon:'dashboard'},
  {id:'explore', label:'Explore models', href:'/more/api?view=explore', icon:'explore'},
  {id:'docs', label:'Quick start', href:'/more/api?view=docs', icon:'docs'},
  {id:'documentation', label:'Documentation', href:'/docs', icon:'documentation'},
  {id:'pricing', label:'Pricing', href:'/more/api?view=pricing', icon:'pricing'},
  {id:'keys', label:'API keys', href:'/more/api?view=keys', icon:'keys'},
  {id:'providers', label:'Providers', href:'/more/api?view=providers', icon:'providers'},
  {id:'analytics', label:'Analytics', href:'/more/api?view=analytics', icon:'analytics'},
  {id:'billing', label:'Billing', href:'/more/api?view=billing', icon:'card'},
  {id:'status', label:'Status', href:'/status', icon:'status'},
] as const
const preference = 'esquisse.api.collapsed'
type Page = typeof menu[number]
function target(item:Page) {
  return item.id === 'documentation' || item.id === 'status' ? '_blank' : undefined
}

export function ApiShell({active,balance,children}:{active:string; balance:number|null; children:ReactNode}) {
  const ui=useCopy()
  const shell = useRef<HTMLDivElement>(null)
  const [collapsed,setCollapsed] = useState(false)
  const [search,setSearch] = useState(false)
  useEffect(()=>{
    const nav = shell.current?.querySelector<HTMLElement>('#api-links')
    const link = nav?.querySelector<HTMLElement>('[aria-current="page"]')
    if (!nav || !link) return
    const reveal = ()=>{
      if (nav.scrollWidth<=nav.clientWidth) return
      nav.scrollLeft += link.getBoundingClientRect().left-nav.getBoundingClientRect().left-(nav.clientWidth-link.offsetWidth)/2
    }
    const observer = new ResizeObserver(reveal)
    observer.observe(nav)
    observer.observe(link)
    return ()=>observer.disconnect()
  },[active])
  useEffect(() => {
    try { setCollapsed(localStorage.getItem(preference) === 'true') } catch { /* Storage is optional. */ }
    const header = document.querySelector('.mast')
    if (!header) return
    const observer = new ResizeObserver(() => {
      shell.current?.style.setProperty('--header-height', header.getBoundingClientRect().height + 'px')
    })
    observer.observe(header)
    return () => observer.disconnect()
  },[])
  function toggle() {
    setCollapsed(!collapsed)
    try { localStorage.setItem(preference,String(!collapsed)) } catch { /* Keep the in-page choice. */ }
  }
  const toggleLabel = collapsed ? 'Expand API sidebar' : 'Collapse API sidebar'
  function link(item:Page) {
    return <a key={item.id} href={item.href} className={item.id === 'keys' ? 'api-account-start' : undefined} title={collapsed ? item.label : undefined}
      aria-label={collapsed ? item.label : undefined} aria-current={active === item.id ? 'page' : undefined}
      target={target(item)} rel="noopener">
      <Icon name={item.icon}/><span>{ui(item.label)}</span>
      {item.id === 'billing' && balance !== null && <small className="billing-nav-balance"><Money cents={balance}/></small>}
    </a>
  }
  return <div ref={shell} className="api-shell" data-collapsed={collapsed}>
    <aside className="api-rail">
      <div className="api-brand">
        <strong>Esquisse API</strong>
        <button aria-label={ui("Search API")} title={ui("Search API")} aria-haspopup="dialog" onClick={()=>setSearch(true)}><Icon name="search"/></button>
        <button aria-expanded={!collapsed} aria-label={toggleLabel} title={toggleLabel} aria-controls="api-links" onClick={toggle}><Icon name="sidebar"/></button>
      </div>
      <nav id="api-links" aria-label="API navigation">
        {menu.map(item => item.id === 'status'
          ? <div key={item.id} className="api-utilities"><TopUp balance={balance}/>{link(item)}</div>
          : link(item))}
      </nav>
    </aside>
    {children}
    {search && <ApiSearch dismiss={()=>setSearch(false)}/>}
  </div>
}

function ApiSearch({dismiss}:{dismiss:()=>void}) {
  const ui=useCopy()
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const results = useRef<HTMLDivElement>(null)
  const [query,setQuery] = useState('')
  const [category,setCategory] = useState('All')
  const needle = query.trim().toLowerCase()
  const pages = category === 'All' && needle ? menu.filter(item=>[item.label,ui(item.label)].some(label=>label.toLowerCase().includes(needle))) : []
  const matches = entries.filter(item => (category === 'All' || category === item.category) &&
    [item.name,item.provider,item.category,item.description,item.id].join(' ').toLowerCase().includes(needle))
  useEffect(() => {
    dialog.current?.showModal()
    input.current?.focus()
  },[])
  useEffect(()=>{ results.current?.scrollTo(0,0) },[query,category])
  return <dialog className="api-search-dialog" ref={dialog} aria-label={ui("Search Esquisse API")} onClose={dismiss}
    onClick={e=>{ if(e.target === e.currentTarget) dialog.current?.close() }}
    onKeyDown={e=>{
      const links = Array.from(results.current?.querySelectorAll('a') ?? [])
      const index = links.findIndex(link=>link===e.target)
      if (e.target !== input.current && index === -1) return
      if (e.key === 'Escape') {
        e.preventDefault()
        dialog.current?.close()
      }
      if (e.key === 'Enter' && index === -1 && !e.nativeEvent.isComposing) links[0]?.click()
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        if (e.key === 'ArrowUp' && index <= 0) input.current?.focus()
        else links[index + (e.key === 'ArrowDown' ? 1 : -1)]?.focus()
      }
    }}>
    <div className="api-finder">
      <header><Icon name="search"/>
        <input ref={input} type="search" aria-label={ui("Search in Esquisse API")} placeholder={ui("Search in Esquisse API")} value={query} onChange={e=>setQuery(e.target.value)}/>
        <button aria-label={ui("Close search")} onClick={()=>dialog.current?.close()}><Icon name="close"/></button>
      </header>
      <div className="api-chips" role="group" aria-label={ui("Filter results")}>
        {['All',...categories].map(name=><button key={name} aria-pressed={category===name} onClick={()=>setCategory(name)}>{name}</button>)}
      </div>
      <div className="api-matches" ref={results} onClick={e=>{if ((e.target as Element).closest('a')) dialog.current?.close()}}>
        {pages.map(page=><a href={page.href} key={page.id} target={target(page)} rel="noopener"><Icon name={page.icon}/>{ui(page.label)}</a>)}
        {matches.map(item=><a href={item.href} key={item.id}>
          <img alt="" src={item.category === 'Models' ? item.art : providerMarks[item.provider] || item.art}/>
          <span><strong>{item.name}</strong> <em>{item.category}</em><small>{item.provider} · {item.description}</small></span>
          <CatalogPrice item={item}/>
        </a>)}
        {!matches.length && !pages.length && <p role="status">{ui("No results. Try another name or category.")}</p>}
      </div>
    </div>
  </dialog>
}
