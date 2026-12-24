'use client'
import { Label, useCopy } from './i18n'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AccountIcon } from './account-icon'
import { translator, type Language } from './language'
import { colors, defaultLook, sameLook, type Look } from './appearance-settings'

export const presets = {
  Esquisse:defaultLook,
  Polar:{...defaultLook,accent:'ice',surface:'slate',navigation:'side',density:'compact',corners:'sharp',typeface:'system'},
  Neon:{...defaultLook,accent:'mint',surface:'black',navigation:'dock',corners:'round',density:'compact'},
  Editorial:{...defaultLook,accent:'amber',surface:'black',layout:'focused',density:'roomy',corners:'sharp',typeface:'serif'},
}
type Props = {
  language:Language
  look:Look
  save:(patch:Partial<Look>)=>boolean
  close:()=>void
  error:string
}

export function InterfaceDemo({language,look,save,close,error}:Props) {
  const t=translator(language)
  const [left,setLeft]=useState(false)
  const [collapsed,setCollapsed]=useState(false)
  const ref=useRef<HTMLDialogElement>(null)
  const [initial]=useState(look)
  const changed=!sameLook(initial,look)
  useEffect(()=>{
    ref.current?.showModal()
  },[])

  return createPortal(<dialog className="site-look" data-left={left} data-collapsed={collapsed} lang={language}
    ref={ref} aria-labelledby="look-title" aria-describedby="look-note" onClose={close}
    onClick={e=>{if(e.target===ref.current) ref.current.close()}}>
    <div className="look-wrap">
      <div className="look-head">
        <h2 id="look-title">{t('Customize interface')}</h2><span className="interface-wip">WIP</span>
        <div className="look-actions">
          <button type="button" className="look-move" aria-label={t('Move panel')} title={t('Move panel')} onClick={()=>setLeft(!left)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d={left?'M15 4v16':'M9 4v16'}/></svg>
          </button>
          <button type="button" aria-label={collapsed?t('Expand panel'):t('Minimize panel')} aria-expanded={!collapsed}
            onClick={()=>setCollapsed(!collapsed)}>{collapsed?'+':'−'}</button>
          <button type="button" aria-label={t('Close')} onClick={()=>ref.current?.close()}>×</button>
        </div>
      </div>
      <div className="look-body" hidden={collapsed}>
        <p id="look-note">{t('Changes apply across the site in this browser.')}</p>
        <LookControls language={language} look={look} save={save}/>
      </div>
      {error&&<p role="alert">{error}</p>}
      {!collapsed&&<div className="look-bottom">
        <a className="look-more" href="/appearance" target="_blank" rel="noopener noreferrer">
          {t('See more')}
        </a>
        <div className="look-footer">
          <button type="button" className="look-reset" onClick={()=>save(defaultLook)}>{t('Restore default appearance')}</button>
          <button type="button" disabled={!changed} onClick={()=>save(initial)}>{t('Undo changes')}</button>
        </div>
      </div>}
    </div>
  </dialog>,document.body)
}

export function lookOptions(language:Language) {
  const t=translator(language)
  return {
    accent:{label:t('Accent color'),values:{violet:t('Violet'),mint:t('Mint'),amber:t('Amber'),ice:t('Ice'),rose:t('Rose')}},
    surface:{label:t('Background'),values:{graphite:t('Graphite'),black:t('Black'),slate:t('Slate')}},
    navigation:{label:t('Navigation'),values:{top:t('Top bar'),dock:t('Dock'),side:t('Sidebar')}},
    layout:{label:t('Page layout'),values:{studio:t('Studio'),focused:t('Focused')}},
    typeface:{label:t('Typography'),values:{instrument:'Esquisse',system:t('System'),serif:t('Serif')}},
    density:{label:t('Density'),values:{compact:t('Compact'),normal:t('Standard'),roomy:t('Spacious')}},
    corners:{label:t('Corners'),values:{sharp:t('Sharp'),original:t('Standard'),round:t('Rounded')}},
  } satisfies Record<keyof Look,{label:string,values:Record<string,string>}>
}

export function LookControls({language,look,save,advanced=false}:Pick<Props,'language'|'look'|'save'>&{advanced?:boolean}) {
  const ui=useCopy()
  const t=translator(language)
  const choices=lookOptions(language)
  const color=/^#[0-9a-f]{6}$/i.test(look.accent)?look.accent:colors[look.accent]??colors.violet
  const [hex,setHex]=useState<string|null>(null)
  const validHex=(value:string)=>/^#?[0-9a-f]{6}$/i.test(value)
  function slider(key:'layout'|'corners',name:string,min:number,max:number,step:number,fallback:number) {
    const numeric=Number(look[key])
    const value=Number.isFinite(numeric)?numeric:fallback
    return <label className="look-slider">{name}
      <span>{Number.isFinite(numeric)?value+' px':t('Auto')}</span>
      <input type="range" min={min} max={max} step={step} value={value} aria-label={name}
        style={{backgroundSize:((value-min)/(max-min)*100)+'% 4px, 100% 4px'}}
        onChange={e=>save({[key]:e.target.value})}/>
    </label>
  }
  function options(key:keyof Look) {
    const {label,values}=choices[key]
    return <fieldset className={'look-'+key}>
      <legend>{label}</legend>
      <div className="look-options">{Object.entries(values).map(([value,name])=>
        <button key={value} type="button" aria-label={name} title={name} data-choice={value}
          aria-pressed={look[key]===value} onClick={()=>save({[key]:value})}>
          {(key==='navigation'||(advanced&&key==='layout'))&&<span className="look-sketch" aria-hidden="true"><i/><i/><i/></span>}
          {key==='accent'&&<span className="look-dot" aria-hidden="true">{look[key]===value&&<AccountIcon name="check"/>}</span>}
          {key==='surface'&&<i aria-hidden="true"/>}
          {key==='corners'&&<i aria-hidden="true"/>}
          {key==='typeface'&&<b aria-hidden="true"><Label text="Aa"/></b>}
          <span>{name}</span>
        </button>
      )}</div>
    </fieldset>
  }

  return <>
    <fieldset className="look-presets">
      <legend>{t('Presets')}</legend>
      <div className="look-options">{Object.entries(presets).map(([name,value])=>
        <button type="button" key={name} data-preset={name} onClick={()=>save(value)}
          aria-pressed={sameLook(look,value)}>
          <span className="look-mini" aria-hidden="true"><i/><b>{ui("Aa")}</b><i/></span>{name}
        </button>
      )}</div>
    </fieldset>
    {options('accent')}
    {advanced&&<div className="look-custom">
      <label htmlFor="look-color">{t('Custom color')}</label>
      <input type="text" aria-label={t('Custom color')+' HEX'} value={hex??color.toUpperCase()} maxLength={7}
        spellCheck={false} aria-invalid={hex!==null&&!validHex(hex)} onFocus={e=>e.target.select()}
        onChange={e=>setHex(e.target.value)} onBlur={()=>{
          if(hex!==null&&validHex(hex))save({accent:'#'+hex.replace('#','').toLowerCase()})
          setHex(null)
        }} onKeyDown={e=>{
          if(e.key==='Enter'&&validHex(e.currentTarget.value))e.currentTarget.blur()
          if(e.key==='Escape')setHex(null)
        }}/>
      <input id="look-color" type="color" aria-label={t('Custom color')} value={color} onChange={e=>save({accent:e.target.value})}/>
    </div>}
    {options('surface')}
    {options('navigation')}
    {options('layout')}
    {advanced&&slider('layout',t('Maximum width'),960,1800,20,look.layout==='focused'?1040:1800)}
    {options('typeface')}
    {options('density')}
    {options('corners')}
    {advanced&&slider('corners',t('Corner radius'),0,36,1,look.corners==='sharp'?2:look.corners==='round'?22:10)}
  </>
}
