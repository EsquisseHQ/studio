'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { AudioMenu } from './audio-menu'
import { AgentMenu } from './agent-menu'
import { ImageMenu } from './image-menu'
import { McpMenu } from './mcp-menu'
import { ModelsMenu } from './models-menu'
import { VideoMenu } from './video-menu'
import { StudiosMenu } from './studios-menu'
import { PricingMenu } from './pricing-menu'
import { CommunityMenu } from './community-menu'
import { MoreMenu } from './more-menu'
import { GitHubDialog } from './github-dialog'
import { HeaderActions } from './header-actions'
import { SearchIcon, StudioSearch } from './studio-search'

const sections = [
  ['/image', 'Image'], ['/video', 'Video'], ['/audio', 'Audio'], ['/models', 'Models'],
  ['/mcp', 'MCP'], ['/agent', 'Agentic'], ['/studios', 'Studios'], ['/pricing', 'Pricing'], ['/community', 'Community'],
  ['/more', 'More']
] as const

const menus = {
  '/image': ImageMenu, '/video': VideoMenu, '/audio': AudioMenu,
  '/models': ModelsMenu, '/mcp': McpMenu, '/agent': AgentMenu, '/studios': StudiosMenu, '/pricing': PricingMenu,
  '/community': CommunityMenu, '/more': MoreMenu
} as const

export function Navigation() {
  const path = usePathname()
  const [menu, setMenu] = useState('')
  const nav = useRef<HTMLElement>(null)
  const trigger = useRef<HTMLElement | null>(null)
  const hoverOpened = useRef(false)
  const searchButton = useRef<HTMLButtonElement>(null)
  const searching = menu === 'search'
  const github = useRef<HTMLDialogElement>(null)
  const githubReturn = useRef<HTMLElement | null>(null)
  function openGitHub() {
    githubReturn.current = trigger.current
    setMenu('')
    github.current?.showModal()
  }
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
    if (!menu) return
    function outside(event: PointerEvent) {
      if (!nav.current?.contains(event.target as Node)) setMenu('')
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      if (searching) closeSearch()
      else { setMenu(''); trigger.current?.focus() }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape) }
  }, [menu, searching])
  return <><header className="mast" data-menu-open={Boolean(menu)}><div className="mast-inner">
    <a className="brand" href="/" aria-label="Esquisse home"><img src="/esquisse-logo.png" alt="" /></a>
    <nav aria-label="Main navigation" ref={nav}>
      <div className={'nav-item home-item' + (path === '/' ? ' selected' : '')}>
        <a href="/" aria-current={path === '/' ? 'page' : undefined}>Home</a>
      </div>
      <div className="studio-links" data-searching={searching} onBlur={e => {
        if (searching && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setMenu('')
      }}>
        {sections.map(([href, label]) => {
          const active = href === path || path.startsWith(href + '/')
          const Menu = menus[href]

          const expanded = menu === href
          const panelId = label.toLowerCase() + '-nav-menu'
          return <div className={'nav-item' + (active ? ' selected' : '')} key={href} inert={searching}
            onPointerEnter={e => {
              if (e.pointerType === 'mouse' && !expanded) {
                hoverOpened.current = true; trigger.current = e.currentTarget.firstElementChild as HTMLElement; setMenu(href)
              }
            }}
            onPointerLeave={e => {
              if (e.pointerType === 'mouse' && hoverOpened.current) setMenu('')
            }}
            onBlur={e => { if (expanded && !e.currentTarget.contains(e.relatedTarget)) setMenu(current => current === href ? '' : current) }}>

            {href === '/image' ? <a href="/image" aria-current={active ? 'page' : undefined}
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
              }}>{label}</a> : <button type="button" aria-current={active ? 'page' : undefined}
              aria-expanded={expanded} aria-controls={panelId}
              onClick={e => {trigger.current = e.currentTarget; setMenu(expanded && !hoverOpened.current ? '' : href); hoverOpened.current = false}}>
              {label}</button>}
            <section hidden={!expanded} inert={!expanded} id={panelId}
              onClick={e => { if ((e.target as Element).closest('a')) setMenu('') }}
              className="image-menu" aria-label={label + ' menu'}>
              <Menu onOpenGitHub={openGitHub} />
            </section>
          </div>
        })}
        <button ref={searchButton} type="button" className="search-trigger" inert={searching}
          aria-label="Search" title="Search (Ctrl / ⌘ K)" aria-keyshortcuts="Control+k Meta+k" aria-expanded={searching}
          onClick={() => setMenu('search')}><SearchIcon /></button>
        {searching && <StudioSearch close={closeSearch} />}
      </div>
    </nav><HeaderActions />
  </div></header><GitHubDialog ref={github} onClose={()=>githubReturn.current?.focus()} /></>
}
