'use client'

import { useEffect, useRef, useState } from 'react'
import { AccountIcon } from '../account-icon'
import { LookControls, lookOptions, presets, withTheme } from '../interface-demo'
import { palette } from '../appearance-palette'
import { defaultLook, sameLook, useAppearance, type Look } from '../appearance-settings'
import { translator, useLanguage, type Language } from '../language'
import { NavigationControls } from './navigation-controls'
import { SavedStyles } from './saved-styles'

const groups = [
  {name:'Colors',keys:['accent','surface','ink']},
  {name:'Layout',keys:['navigation','layout','density']},
  {name:'Details',keys:['typeface','corners']},
] as const

function Structure({language,look,jump}:{language:Language,look:Look,jump:(key:keyof Look)=>void}) {
  const t=translator(language)
  const options=lookOptions(language)
  const preset=Object.entries(presets).find(([,value])=>sameLook(look,withTheme(look,value)))
  return <div className="looks-tree">
    <div className="tree-root"><AccountIcon name="appearance"/>{preset?.[0]??t('Custom')}</div>
    <div className="tree-branches">
      {groups.map(group=><section key={group.name}>
        <h2>{t(group.name)}</h2>
        {group.keys.map(key=>{
          const {values,label}=options[key]
          const value=look[key]
          const color=key==='accent'||key==='surface'||key==='ink'?palette(look)[key]:null
          const display=(values as Record<string,string>)[value]??(color?color.toUpperCase():value+' px')
          return <button type="button" key={key} onClick={()=>jump(key)}>
            <span>{label}</span>
            <b>{color&&<i style={{background:color}}/>}{display}</b>
          </button>
        })}
      </section>)}
    </div>
  </div>
}

function Preview({language,look}:{language:Language,look:Look}) {
  const t=translator(language)
  const [url,setUrl]=useState('/')
  const [mobile,setMobile]=useState(false)
  const [tree,setTree]=useState(false)
  const [expanded,setExpanded]=useState(false)
  const stage=useRef<HTMLDivElement>(null)
  const frame=useRef<HTMLIFrameElement>(null)
  const touchY=useRef(0)
  const [size,setSize]=useState({width:0,height:0})
  useEffect(()=>{
    const observer=new ResizeObserver(([entry])=>{
      const {width,height}=entry.contentRect
      setSize({width,height})
    })
    observer.observe(stage.current!)
    return ()=>observer.disconnect()
  },[])
  useEffect(()=>{
    if(!expanded)return
    function escape(e:KeyboardEvent){if(e.key==='Escape')setExpanded(false)}
    window.addEventListener('keydown',escape)
    return ()=>window.removeEventListener('keydown',escape)
  },[expanded])
  function jump(key:keyof Look) {
    setExpanded(false)
    requestAnimationFrame(()=>{
      const group=document.querySelector<HTMLElement>('.look-page .look-'+key)
      group?.scrollIntoView({block:'center'})
      const target=group?.querySelector<HTMLButtonElement>('button[aria-pressed=true]')
        ??group?.querySelector('input')??group?.nextElementSibling?.querySelector('input')??group?.querySelector('button')
      target?.focus({preventScroll:true})
    })
  }
  const width=mobile?390:Math.max(1280,Math.floor(size.width))
  const height=mobile?844:Math.round(Math.max(800,Math.min(1200,size.height*width/Math.max(1,size.width))))
  const scale=Math.min(1,size.width/width,size.height/height)
  const expandLabel=t(expanded?'Exit preview':'Expand preview')
  return <section className="looks-preview" aria-label={t('Live preview')} data-expanded={expanded}>
    <div className="looks-bar">
      <strong>{t('Live preview')}</strong>
      {!tree&&<div className="looks-select">
        <select aria-label={t('Live preview')} value={url} onChange={e=>setUrl(e.target.value)}>
          <option value="/">{t('Home')}</option>
          <option value="/affiliate">{t('Affiliate program')}</option>
          <option value="/creator-hub/help-center">{t('Help Center')}</option>
          <option value="/image">{t('Image')}</option>
          <option value="/video">{t('Video')}</option>
          <option value="/audio">{t('Audio')}</option>
          <option value="/community">{t('Community')}</option>
        </select>
        <AccountIcon name="chevron"/>
      </div>}
      <div className="looks-modes">
        <button type="button" title={t('Desktop')} aria-label={t('Desktop')} aria-pressed={!tree&&!mobile} onClick={()=>{setTree(false);setMobile(false)}}><AccountIcon name="device"/></button>
        <button type="button" title={t('Mobile')} aria-label={t('Mobile')} aria-pressed={!tree&&mobile} onClick={()=>{setTree(false);setMobile(true)}}><AccountIcon name="phone"/></button>
        <button type="button" title={t('Structure')} aria-label={t('Structure')} aria-pressed={tree} onClick={()=>setTree(!tree)}><AccountIcon name="tree"/><span>{t('Structure')}</span></button>
      </div>
      <button type="button" title={expandLabel} aria-label={expandLabel} aria-pressed={expanded} onClick={()=>setExpanded(!expanded)}><AccountIcon name={expanded?'shrink':'expand'}/></button>
    </div>
    <div className="looks-stage" ref={stage} data-tree={tree}>
      {tree?<Structure language={language} look={look} jump={jump}/>:scale>0&&
        <div className="looks-frame" tabIndex={0} role="region" aria-label={t('Live preview')}
          style={{width:width*scale,height:height*scale}}
          onWheel={e=>{
            if(!e.ctrlKey)frame.current?.contentWindow?.scrollBy(0,e.deltaY*(e.deltaMode===1?16:1)/scale)
          }}
          onTouchStart={e=>{touchY.current=e.touches[0].clientY}}
          onTouchMove={e=>{
            const y=e.touches[0].clientY
            frame.current?.contentWindow?.scrollBy(0,(touchY.current-y)/scale)
            touchY.current=y
          }}
          onKeyDown={e=>{
            const distance:Record<string,number>={ArrowDown:60,ArrowUp:-60,PageUp:-height*.9,PageDown:height*.9,Home:-1e7,End:1e7}
            if(Object.hasOwn(distance,e.key)){
              e.preventDefault()
              frame.current?.contentWindow?.scrollBy(0,distance[e.key])
            }
          }}>
          <iframe ref={frame} inert title={t('Live preview')} src={url} style={{width,height,transform:'scale('+scale+')'}}/>
        </div>}
    </div>
    {!tree&&<div className="looks-size">{width} × {height} <span>·</span> {Math.round(scale*100)}%</div>}
  </section>
}

export function Appearance() {
  const language=useLanguage()
  const t=translator(language)
  const {look,initial,save,failed,ready}=useAppearance()
  return <main className="site-look look-page" lang={language}>
    <header>
      <a href="/" aria-label={t('Home')}><img src="/esquisse-logo.png" alt="" width="31" height="31"/></a>
      <h1>{t('Customize interface')}</h1><span className="interface-wip">WIP</span>
      <div className="look-footer">
        {ready&&!failed&&<span className="looks-status" title={t('Changes apply across the site in this browser.')}><AccountIcon name="check"/>{t('Saved in this browser')}</span>}
        <button type="button" disabled={sameLook(look,initial)} onClick={()=>save(initial)}><AccountIcon name="undo"/>{t('Undo changes')}</button>
        <button type="button" title={t('Restore default appearance')} aria-label={t('Restore default appearance')} disabled={sameLook(look,defaultLook)} onClick={()=>save(defaultLook)}><AccountIcon name="update"/>{t('Reset')}</button>
      </div>
    </header>
    <div className="looks-layout">
      <section className="look-body" aria-label={t('Customize interface')}>
        {failed&&<p role="alert">{t('Could not save your settings.')}</p>}
        <LookControls language={language} look={look} save={save} advanced>
          <NavigationControls language={language} look={look} save={save}/>
          <SavedStyles language={language} look={look} save={save}/>
        </LookControls>
      </section>
      <Preview language={language} look={look}/>
    </div>
  </main>
}
