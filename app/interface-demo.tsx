'use client'

import { type ReactNode, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLayoutLibrary } from './appearance/layout-library'
import { AccountIcon } from './account-icon'
import { translator, type Language } from './language'
import { ColorControl, ThemeSample } from './appearance-colors'
import { colors, defaultLook, sameLook, type Look } from './appearance-settings'

export const presets = {
  Esquisse:defaultLook,
  Polar:{...defaultLook,accent:'ice',surface:'slate',ink:'sky',density:'compact',corners:'sharp',typeface:'system'},
  Neon:{...defaultLook,accent:'mint',surface:'black',typeface:'space',corners:'round',density:'compact'},
  Editorial:{...defaultLook,accent:'amber',surface:'coffee',ink:'ivory',density:'roomy',corners:'sharp',typeface:'serif'},
  Sakura:{...defaultLook,accent:'rose',surface:'plum',ink:'blush',typeface:'manrope',corners:'round'},
  Linen:{...defaultLook,accent:'#e5a060',surface:'paper',typeface:'playfair',density:'roomy'},
}
export function withTheme(look:Look,theme:Look):Look {
  return {...theme,navigation:look.navigation,layout:look.layout,order:look.order,railMode:look.railMode,rightMode:look.rightMode,topMode:look.topMode,dockMode:look.dockMode}
}

export function NavigationSketch({position}:{position:string}) {
  return <span className="look-sketch" data-position={position} aria-hidden="true"><i/><i/><i/></span>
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
        <LookControls language={language} look={look} save={save}>
          <LayoutShortcuts language={language} look={look} save={save}/>
        </LookControls>
      </div>
      {error&&<p role="alert">{error}</p>}
      {!collapsed&&<div className="look-bottom">
        <a className="look-more" href="/appearance" target="_blank" rel="noopener noreferrer">
          {t('Edit & save layouts')}
        </a>
        <div className="look-footer">
          <button type="button" className="look-reset" onClick={()=>save(defaultLook)}>{t('Restore default appearance')}</button>
          <button type="button" disabled={!changed} onClick={()=>save(initial)}>{t('Undo changes')}</button>
        </div>
      </div>}
    </div>
  </dialog>,document.body)
}

function LayoutShortcuts({language,look,save}:Pick<Props,'language'|'look'|'save'>) {
  const {styles}=useLayoutLibrary()
  if(!styles.length)return null
  return <fieldset className="layout-shortcuts">
    <legend>{translator(language)('My layouts')}</legend>
    <div>{styles.map(style=><button type="button" key={style.name} title={style.name}
      aria-pressed={sameLook(look,style.look)} onClick={()=>save(style.look)}>
      <span className="layout-swatch" style={{color:colors[style.look.accent]??style.look.accent}}>
        <NavigationSketch position={style.look.navigation}/>
      </span>
      <span>{style.name}</span>
    </button>)}</div>
  </fieldset>
}

export function lookOptions(language:Language) {
  const t=translator(language)
  return {
    accent:{label:t('Accent color'),values:{violet:t('Violet'),mint:t('Mint'),amber:t('Amber'),ice:t('Ice'),rose:t('Rose')}},
    surface:{label:t('Background'),values:{graphite:t('Graphite'),black:t('Black'),slate:t('Slate'),midnight:t('Midnight'),plum:t('Plum'),forest:t('Forest'),coffee:t('Coffee'),paper:t('Paper')}},
    ink:{label:t('Text color'),values:{auto:t('Adaptive'),white:t('White'),mist:t('Mist'),ivory:t('Ivory'),blush:t('Blush'),lilac:t('Lilac'),sky:t('Sky'),ink:t('Ink')}},
    navigation:{label:t('Navigation'),values:{top:t('Top bar'),dock:t('Bottom bar'),side:t('Left bar'),right:t('Right bar')}},
    layout:{label:t('Content width'),values:{studio:t('Auto'),focused:t('Focused')}},
    typeface:{label:t('Typography'),values:{instrument:'Esquisse',geist:'Geist',manrope:'Manrope',space:'Space Grotesk',dm:'DM Sans',plex:'IBM Plex Mono',playfair:'Playfair Display',system:t('System'),serif:t('Serif')}},
    density:{label:t('Density'),values:{compact:t('Compact'),normal:t('Standard'),roomy:t('Spacious')}},
    corners:{label:t('Corners'),values:{sharp:t('Sharp'),original:t('Standard'),round:t('Rounded')}},
  } satisfies Record<Exclude<keyof Look,'order'|'railMode'|'rightMode'|'topMode'|'dockMode'>,{label:string,values:Record<string,string>}>
}

export function LookControls({language,look,save,advanced=false,children}:Pick<Props,'language'|'look'|'save'>&{advanced?:boolean,children?:ReactNode}) {
  const t=translator(language)
  const choices=lookOptions(language)
  function slider(key:'layout'|'corners',name:string,min:number,max:number,step:number,fallback:number) {
    const numeric=Number(look[key])
    const value=Number.isFinite(numeric)?numeric:fallback
    return <label className="look-slider">{name}
      <span>{Number.isFinite(numeric)||look[key]==='focused'?value+' px':t('Auto')}</span>
      <input type="range" min={min} max={max} step={step} value={value} aria-label={name}
        style={{backgroundSize:((value-min)/(max-min)*100)+'% 4px, 100% 4px'}}
        onChange={e=>save({[key]:e.target.value})}/>
    </label>
  }
  function options(key:keyof typeof choices) {
    const {label,values}=choices[key]
    if(key==='accent'||key==='surface'||key==='ink')return <ColorControl channel={key} label={label}
      values={values} language={language} look={look} save={save}/>
    return <fieldset className={'look-'+key}>
      <legend>{label}</legend>
      <div className="look-options">{Object.entries(values).map(([value,name])=>
        <button key={value} type="button" aria-label={name} title={name} data-choice={value}
          aria-pressed={look[key]===value} onClick={()=>save({[key]:value})}>
          {(key==='navigation'||(advanced&&key==='layout'))&&<NavigationSketch position={value}/>}
          {key==='corners'&&<i aria-hidden="true"/>}
          {key==='typeface'&&<b aria-hidden="true">Aa</b>}
          <span>{name}</span>
        </button>
      )}</div>
    </fieldset>
  }

  return <>
    {options('navigation')}
    {children}
    <fieldset className="look-presets">
      <legend>{t('Themes')}</legend>
      <div className="look-options">{Object.entries(presets).map(([name,value])=>
        <button type="button" key={name} data-preset={name} onClick={()=>save(withTheme(look,value))}
          aria-pressed={sameLook(look,withTheme(look,value))}>
          <ThemeSample look={value}/>
          <span className="theme-name">{name}{sameLook(look,withTheme(look,value))&&<AccountIcon name="check"/>}</span>
        </button>
      )}</div>
    </fieldset>
    {options('accent')}
    {options('surface')}
    {options('layout')}
    {advanced&&slider('layout',t('Maximum width'),960,1800,20,look.layout==='focused'?1040:1800)}
    {advanced&&<p className="width-hint">{t('Focused centers content up to 1,040 px wide.')}</p>}
    {advanced?options('typeface'):<label className="look-font-select">
      {choices.typeface.label}
      <select value={look.typeface} data-choice={look.typeface} onChange={event=>save({typeface:event.target.value})}>
        {Object.entries(choices.typeface.values).map(([value,label])=>
          <option key={value} value={value} data-choice={value}>{label}</option>)}
      </select>
    </label>}
    {options('ink')}
    {options('density')}
    {options('corners')}
    {advanced&&slider('corners',t('Corner radius'),0,36,1,look.corners==='sharp'?2:look.corners==='round'?22:10)}
  </>
}
