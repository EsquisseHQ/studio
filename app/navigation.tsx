'use client'
import { useCopy } from './i18n'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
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

import { icons, orderedSections, sections } from './navigation-sections'
import { navigationMode, useAppearance } from './appearance-settings'

const menus = {
  '/image': ImageMenu, '/video': VideoMenu, '/audio': AudioMenu,
  '/models': ModelsMenu, '/mcp': McpMenu, '/agent': AgentMenu, '/pricing': PricingMenu,
  '/more/api': ApiMenu, '/community': CommunityMenu, '/more': MoreMenu
} as const

// A separate transition snapshot would escape the list's scroll clip.
// Omit clipped items behind the sticky controls while capturing the bar.
function markClippedItems(list: HTMLElement, edge: string) {
  if (edge === 'top') return
  const vertical = edge !== 'dock'
  const viewport = list.getBoundingClientRect()
  const tools = list.querySelector('.nav-tools')!.getBoundingClientRect()
  const items = [...list.querySelectorAll<HTMLElement>('.nav-item')]
  const clipped = items.map(item => {
    const rect = item.getBoundingClientRect()
    return vertical
      ? rect.top < Math.max(viewport.top, 0) || rect.bottom > tools.top + 1
      : rect.left < viewport.left || rect.right > tools.left + 1
  })
  items.forEach((item,index) => item.toggleAttribute('data-clipped',clipped[index]))
}

export function Navigation() {
  const appearance=useAppearance()
  const {order,navigation,typeface}=appearance.look
  const ui=useCopy()
  const path = usePathname()
  const activeSection = path === '/upscale' ? '/image' :
    path === '/studios' || path.startsWith('/studios/') ? '/more' :
    sections.find(([href]) => path === href || path.startsWith(href + '/'))?.[0]
  const language = useLanguage()
  const t = translator(language)
  const [menu, setMenu] = useState('')
  const [narrow, setNarrow] = useState(false)
  const [drawerEdge, setDrawerEdge] = useState('')
  const toggle = useRef<HTMLButtonElement>(null)
  const nav = useRef<HTMLElement>(null)
  const trigger = useRef<HTMLElement | null>(null)
  const hoverOpened = useRef(false)
  const motion = useRef<ViewTransition | null>(null)
  const togglePoint = useRef<{x:number,y:number} | null>(null)
  const searchButton = useRef<HTMLButtonElement>(null)
  const searching = menu === 'search'

  const drawer = narrow && (navigation === 'side' || navigation === 'right')
  const sidebar = drawer && drawerEdge === navigation
  const mode = navigationMode(navigation)
  const collapsed = drawer ? !sidebar : appearance.look[mode] === 'icons'
  const toggleLabel = t(collapsed ? 'Expand navigation' : 'Collapse navigation')

  useEffect(() => {
    const media = window.matchMedia('(max-width: 959px)')
    function resize() {
      setNarrow(media.matches)
      setDrawerEdge('')
    }
    resize()
    media.addEventListener('change', resize)
    return () => media.removeEventListener('change', resize)
  }, [])

  useEffect(() => {
    setDrawerEdge('')
    setMenu('')
  }, [navigation])

  // Capture the bar only. The workspace stays live while the controls move.
  function changeBar(update: () => void) {
    const root = document.documentElement
    const list = nav.current
    const bar = list?.closest('header')
    if (!list || !bar || !document.startViewTransition || !CSS.supports('view-transition-name: match-element') ||
        matchMedia('(prefers-reduced-motion: reduce)').matches) {
      update()
      return
    }

    motion.current?.skipTransition()
    const before = bar.offsetHeight
    markClippedItems(list, navigation)
    root.dataset.navMotion = 'true'
    const transition = document.startViewTransition(() => {
      if (!bar.isConnected) return
      flushSync(update)
      markClippedItems(list, navigation)
      // Wrapped rows change height on small screens. Ease the page into its new position.
      const offset = before - bar.offsetHeight
      if (navigation === 'top' && offset) {
        bar.animate([{marginBottom:offset+'px'}, {marginBottom:'0px'}], {
          duration:230, easing:'cubic-bezier(.22,.75,.22,1)'
        })
      }
    })
    motion.current = transition

    // While the bar is captured, the browser sends taps to the document root.
    // A second press at the previous or new button position reverses the toggle.
    const origin = toggle.current?.getBoundingClientRect()
    function repeat(event: PointerEvent) {
      if (event.target !== root || event.button !== 0 || motion.current !== transition) return
      const hit = [origin, toggle.current?.getBoundingClientRect()].some(rect =>
        rect && event.clientX >= rect.left && event.clientX <= rect.right &&
        event.clientY >= rect.top && event.clientY <= rect.bottom)
      if (!hit) return
      event.stopPropagation()
      transition.skipTransition()
      transition.updateCallbackDone.then(() => toggle.current?.click())
    }
    document.addEventListener('pointerdown', repeat, true)
    transition.finished.finally(() => {
      document.removeEventListener('pointerdown', repeat, true)
      if (motion.current !== transition) return
      motion.current = null
      delete root.dataset.navMotion
      list.querySelectorAll('[data-clipped]').forEach(item=>item.removeAttribute('data-clipped'))
    })
  }

  function toggleBar(event: React.MouseEvent<HTMLButtonElement>) {
    // Relayout can move a menu trigger under the stationary pointer.
    if (event.detail) togglePoint.current = {x:event.clientX,y:event.clientY}
    hoverOpened.current = false
    setMenu('')
    changeBar(() => {
      if (drawer) setDrawerEdge(collapsed ? navigation : '')
      else appearance.save({[mode]:collapsed ? 'labels' : 'icons'})
    })
  }

  // Keep the open panel flush with its trigger, even near a viewport edge.
  useLayoutEffect(() => {
    const button = trigger.current
    const panel = button?.parentElement?.querySelector<HTMLElement>('.image-menu')
    if (!menu || searching || !button || !panel) return
    function position() {
      if (!button || !panel) return
      const edge = document.documentElement.dataset.navigation
      const rect = button.getBoundingClientRect()
      if (edge === 'top' || !edge) {
        // After reordering, a normally left-aligned menu may be at the right edge.
        panel.style.removeProperty('--menu-shift')
        if (window.innerWidth <= 880) return
        const bounds=panel.getBoundingClientRect()
        const shift=Math.max(8-bounds.left,Math.min(0,document.documentElement.clientWidth-8-bounds.right))
        if (shift) panel.style.setProperty('--menu-shift',shift+'px')
      } else if (edge === 'dock') {
        const x = Math.min(rect.left + rect.width / 2 - panel.offsetWidth / 2, document.documentElement.clientWidth - panel.offsetWidth - 8)
        panel.style.setProperty('--menu-x', Math.max(8, x) + 'px')
      } else {
        const y = Math.min(rect.top - 10, window.innerHeight - panel.offsetHeight - 8)
        panel.style.setProperty('--menu-y', Math.max(8, y) + 'px')
      }
    }
    position()
    const observer = new ResizeObserver(position)
    observer.observe(panel)
    const bar = nav.current
    bar?.addEventListener('scroll', position)
    window.addEventListener('resize', position)
    return () => {
      observer.disconnect()
      bar?.removeEventListener('scroll', position)
      window.removeEventListener('resize', position)
    }
  }, [menu, searching, order, navigation, collapsed, typeface, language])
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
      const target = event.target as Element
      if (!nav.current?.contains(target) && !toggle.current?.contains(target)) setMenu('')
      if (target.matches('.mast') || !target.closest('.mast, dialog')) setDrawerEdge('')
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      if (!menu && sidebar) {
        if (document.querySelector('.account-panel, dialog[open]')) return
        setDrawerEdge('')
        toggle.current?.focus()
        return
      }
      if (searching) closeSearch()
      else { setMenu(''); trigger.current?.focus() }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape) }
  }, [menu, searching, sidebar])
  return <header lang={language} className="mast" data-menu-open={Boolean(menu)} data-compact={collapsed} data-sidebar={sidebar}><div className="mast-inner">
    <div className="mast-start">
      <a className="brand" href="/" aria-label="Esquisse home"><img src="/esquisse-logo.png" alt="" /></a>
    </div>
    <nav aria-label={ui("Main navigation")} id="site-nav" ref={nav}
      onPointerMoveCapture={()=>{togglePoint.current=null}} onPointerLeave={()=>{if (!motion.current) togglePoint.current=null}}>
      <div className={'nav-item home-item' + (path === '/' ? ' selected' : '')}>
        <a href="/" title={t('Home')} aria-current={path === '/' ? 'page' : undefined}><AccountIcon name="home"/><span className="nav-label">{t('Home')}</span></a>
      </div>
      <div className="studio-links" data-searching={searching} onBlur={e => {
        if (searching && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setMenu('')
      }}>
        {orderedSections(order).map(([href, label]) => {
          const active = href === activeSection
          const Menu = menus[href]

          const expanded = menu === href
          const panelId = label.toLowerCase() + '-nav-menu'
          return <div className={'nav-item' + (active ? ' selected' : '')} key={href} inert={searching}
            onPointerEnter={e => {
              if (drawer || motion.current) return
              const point = togglePoint.current
              if (point && Math.abs(e.clientX-point.x)<1 && Math.abs(e.clientY-point.y)<1) return
              if (e.pointerType === 'mouse' && !expanded) {
                hoverOpened.current = true; trigger.current = e.currentTarget.firstElementChild as HTMLElement; setMenu(href)
              }
            }}
            onPointerLeave={e => {
              if (e.pointerType === 'mouse' && hoverOpened.current) setMenu('')
            }}
            onBlur={e => { if (expanded && !e.currentTarget.contains(e.relatedTarget)) setMenu(current => current === href ? '' : current) }}>

            {href === '/image' ? <Link href="/image" aria-current={active ? 'page' : undefined}
              title={t(label)} aria-expanded={expanded} aria-controls={panelId}
              onKeyDown={e => {
                if (e.key !== 'ArrowDown') return
                e.preventDefault(); trigger.current = e.currentTarget; hoverOpened.current = false; setMenu(href)
                requestAnimationFrame(() => document.querySelector<HTMLElement>('#image-nav-menu a')?.focus())
              }}
              onClick={e => {
                if (path !== '/image' || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
                e.preventDefault(); trigger.current = e.currentTarget
                setMenu(expanded && !hoverOpened.current ? '' : href); hoverOpened.current = false
              }}><AccountIcon name={icons[href]}/><span className="nav-label">{t(label)}</span></Link> : <button type="button" aria-current={active ? 'page' : undefined}
              title={t(label)} aria-expanded={expanded} aria-controls={panelId}
              onClick={e => {trigger.current = e.currentTarget; setMenu(expanded && !hoverOpened.current ? '' : href); hoverOpened.current = false}}>
              <AccountIcon name={icons[href]}/><span className="nav-label">{t(label)}</span></button>}
            <section hidden={!expanded} inert={!expanded} id={panelId}
              onClick={e => {
                const target=e.target as Element
                if(target.closest('a')) { setMenu(''); setDrawerEdge('') }
                // A disclosure can shrink the menu out from under the pointer.
                else if(target.closest('button[aria-expanded]'))hoverOpened.current=false
              }}
              className="image-menu" aria-label={ui('{name} menu').replace('{name}',t(label))}>
              <Menu />
            </section>
          </div>
        })}
        <div className="nav-tools" inert={searching}>
          <button ref={searchButton} type="button" className="search-trigger"
            aria-label={t('Search')} title={t('Search')+' (Ctrl / ⌘ K)'} aria-keyshortcuts="Control+k Meta+k" aria-expanded={searching}
            onClick={() => setMenu('search')}><SearchIcon /></button>
          <button className="rail-toggle" ref={toggle} type="button" aria-expanded={!collapsed} aria-controls="site-nav"
            aria-label={toggleLabel} title={toggleLabel} onClick={toggleBar}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="4" width="18" height="16" rx="3"/>
              <path d="M3 10h18"/>
              {collapsed && <path d="M5 6h14v2H5z" fill="currentColor" stroke="none" opacity=".55"/>}
            </svg>
          </button>
        </div>
        {searching && <StudioSearch close={closeSearch} />}
      </div>
    </nav><HeaderActions language={language} appearance={appearance}/>
  </div></header>
}
