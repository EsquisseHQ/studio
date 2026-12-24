'use client'
import { useCopy } from './i18n'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { AudioMenu } from './audio-menu'
import { AgentMenu } from './agent-menu'
import { ImageMenu } from './image-menu'
import { McpMenu } from './mcp-menu'
import { ModelsMenu } from './models-menu'
import { VideoMenu } from './video-menu'
import { ApiMenu } from './api-menu'
import { PricingMenu } from './pricing-menu'
import { CommunityMenu } from './community-menu'
import { MoreMenu } from './more-menu'
import { translator, useLanguage } from './language'
import { HeaderActions } from './header-actions'
import { AccountIcon } from './account-icon'
import { SearchIcon, StudioSearch } from './studio-search'

const sections = [
  ['/image', 'Image'], ['/video', 'Video'], ['/audio', 'Audio'], ['/mcp', 'MCP'], ['/models', 'Models'],
  ['/agent', 'Agentic'], ['/pricing', 'Pricing'], ['/more/api', 'API'], ['/community', 'Community'],
  ['/more', 'More']
] as const

const icons = {
  '/image':'image', '/video':'video', '/audio':'audio', '/models':'grid', '/mcp':'plug',
  '/agent':'sparkle', '/pricing':'tag', '/more/api':'code', '/community':'community', '/more':'info'
} as const

const menus = {
  '/image': ImageMenu, '/video': VideoMenu, '/audio': AudioMenu,
  '/models': ModelsMenu, '/mcp': McpMenu, '/agent': AgentMenu, '/pricing': PricingMenu,
  '/more/api': ApiMenu, '/community': CommunityMenu, '/more': MoreMenu
} as const

export function Navigation() {
  const ui=useCopy()
  const path = usePathname()
  const activeSection = path === '/upscale' ? '/image' :
    path === '/studios' || path.startsWith('/studios/') ? '/more' :
    sections.find(([href]) => path === href || path.startsWith(href + '/'))?.[0]
  const language = useLanguage()
  const t = translator(language)
  const [menu, setMenu] = useState('')
  const [sidebar, setSidebar] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const nav = useRef<HTMLElement>(null)
  const trigger = useRef<HTMLElement | null>(null)
  const hoverOpened = useRef(false)
  const searchButton = useRef<HTMLButtonElement>(null)
  const searching = menu === 'search'
  function closeSearch() {
    setMenu('')
    requestAnimationFrame(() => searchButton.current?.focus())
  }
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        if (event.repeat) return
        if (searching) closeSearch()
        else setMenu('search')
      }
    }
    document.addEventListener('keydown', shortcut)
    return () => document.removeEventListener('keydown', shortcut)
  }, [searching])
  useEffect(() => {
    if (!menu && !sidebar) return
    function outside(event: PointerEvent) {
      if (!nav.current?.contains(event.target as Node) && !toggle.current?.contains(event.target as Node)) {
        setMenu('')
        setSidebar(false)
      }
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      if (!menu && sidebar) { setSidebar(false); toggle.current?.focus(); return }
      if (searching) closeSearch()
      else { setMenu(''); trigger.current?.focus() }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape) }
  }, [menu, searching, sidebar])
  return <header lang={language} className="mast" data-menu-open={Boolean(menu)} data-sidebar={sidebar||searching}><div className="mast-inner">
    <a className="brand" href="/" aria-label="Esquisse home"><img src="/esquisse-logo.png" alt="" /></a>
    <button className="rail-toggle" ref={toggle} type="button" aria-expanded={sidebar||searching} aria-controls="site-nav"
      aria-label={t('Navigation')} onClick={()=>{setSidebar(!sidebar&&!searching); setMenu('')}}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M3 5h18M3 12h18M3 19h18"/></svg>
    </button>
    <nav aria-label={ui("Main navigation")} id="site-nav" ref={nav}>
      <div className={'nav-item home-item' + (path === '/' ? ' selected' : '')}>
        <a href="/" aria-current={path === '/' ? 'page' : undefined}><AccountIcon name="home"/>{t('Home')}</a>
      </div>
      <div className="studio-links" data-searching={searching} onBlur={e => {
        if (searching && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setMenu('')
      }}>
        {sections.map(([href, label]) => {
          const active = href === activeSection
          const Menu = menus[href]

          const expanded = menu === href
          const panelId = label.toLowerCase() + '-nav-menu'
          return <div className={'nav-item' + (active ? ' selected' : '')} key={href} inert={searching}
            onPointerEnter={e => {
              if (sidebar && toggle.current?.offsetWidth) return
              if (e.pointerType === 'mouse' && !expanded) {
                hoverOpened.current = true; trigger.current = e.currentTarget.firstElementChild as HTMLElement; setMenu(href)
              }
            }}
            onPointerLeave={e => {
              if (e.pointerType === 'mouse' && hoverOpened.current) setMenu('')
            }}
            onBlur={e => { if (expanded && !e.currentTarget.contains(e.relatedTarget)) setMenu(current => current === href ? '' : current) }}>

            {href === '/image' ? <Link href="/image" aria-current={active ? 'page' : undefined}
              aria-expanded={expanded} aria-controls={panelId}
              onKeyDown={e => {
                if (e.key !== 'ArrowDown') return
                e.preventDefault(); trigger.current = e.currentTarget; hoverOpened.current = false; setMenu(href)
                requestAnimationFrame(() => document.querySelector<HTMLElement>('#image-nav-menu a')?.focus())
              }}
              onClick={e => {
                if (path !== '/image' || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
                e.preventDefault(); trigger.current = e.currentTarget
                setMenu(expanded && !hoverOpened.current ? '' : href); hoverOpened.current = false
              }}><AccountIcon name={icons[href]}/>{t(label)}</Link> : <button type="button" aria-current={active ? 'page' : undefined}
              aria-expanded={expanded} aria-controls={panelId}
              onClick={e => {trigger.current = e.currentTarget; setMenu(expanded && !hoverOpened.current ? '' : href); hoverOpened.current = false}}>
              <AccountIcon name={icons[href]}/>{t(label)}</button>}
            <section hidden={!expanded} inert={!expanded} id={panelId}
              onClick={e => {
                const target=e.target as Element
                if(target.closest('a'))setMenu('')
                // A disclosure can shrink the menu out from under the pointer.
                else if(target.closest('button[aria-expanded]'))hoverOpened.current=false
              }}
              className="image-menu" aria-label={ui('{name} menu').replace('{name}',t(label))}>
              <Menu />
            </section>
          </div>
        })}
        <button ref={searchButton} type="button" className="search-trigger" inert={searching}
          aria-label={t('Search')} title={t('Search')+' (Ctrl / ⌘ K)'} aria-keyshortcuts="Control+k Meta+k" aria-expanded={searching}
          onClick={() => setMenu('search')}><SearchIcon /></button>
        {searching && <StudioSearch close={closeSearch} />}
      </div>
    </nav><HeaderActions language={language}/>
  </div></header>
}
