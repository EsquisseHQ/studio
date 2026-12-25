import {useEffect, useRef, useState, type CSSProperties} from 'react'
import {AccountIcon} from './account-icon'
import {backgrounds, colors, inks, palette, type ColorKey} from './appearance-palette'
import type {Look} from './appearance-settings'
import {translator, type Language} from './language'

type Sampler=new()=>{open:(options:{signal:AbortSignal})=>Promise<{sRGBHex:string}>}
function sampler(){
  return (window as Window & {EyeDropper?:Sampler}).EyeDropper
}

function parseHex(raw:string){
  const hex=raw.trim().replace(/^#/,'').toLowerCase()
  if(/^[a-f0-9]{6}$/.test(hex))return '#'+hex
  if(/^[a-f0-9]{3}$/.test(hex))return '#'+[...hex].map(c=>c+c).join('')
  return null
}

type ColorProps={
  channel:ColorKey,language:Language,look:Look,label:string,values:Record<string,string>
  save:(patch:Partial<Look>)=>boolean
}
export function ColorControl({channel,language,look,label,values,save}:ColorProps) {
  const t=translator(language)
  const [hex,setHex]=useState<string|null>(null)
  const beforeEdit=useRef<string|null>(null)
  const [canSample,setCanSample]=useState(false)
  const sampling=useRef<AbortController|null>(null)
  useEffect(()=>{
    setCanSample(Boolean(sampler()))
    return ()=>sampling.current?.abort()
  },[])
  const custom=t(channel==='surface'?'Custom background':channel==='ink'?'Custom text color':'Custom color')
  const theme=palette(look)
  const current=theme[channel]
  const choices:Record<string,string>=channel==='accent'?colors:channel==='surface'?backgrounds:{auto:theme.auto,...inks}
  const select=(value:string)=>save({[channel]:value})
  async function pick(){
    const Picker=sampler()
    if(!Picker)return
    const controller=new AbortController()
    sampling.current=controller
    try {
      const result=await new Picker().open({signal:controller.signal})
      const value=parseHex(result.sRGBHex)
      if(value&&!controller.signal.aborted)select(value)
    } catch (error) {
      if(!(error instanceof DOMException&&error.name==='AbortError'))setCanSample(false)
    }
  }
  return <fieldset className={'look-palette look-'+channel}>
    <legend>{label}</legend>
    <div className="look-options">{Object.entries(values).map(([value,name])=>
      <button key={value} type="button" aria-label={name} title={name} data-choice={value}
        aria-pressed={look[channel]===value} onClick={()=>select(value)}>
        <span className="color-sample" aria-hidden="true" style={{'--sample':choices[value]} as CSSProperties}>
          {channel==='ink'?'Aa':look[channel]===value&&<AccountIcon name="check"/>}
        </span>
        <span>{name}</span>
      </button>
    )}</div>
    <div className="look-custom" data-custom={look[channel].startsWith('#')}>
      <label htmlFor={'color-'+channel}>{custom}</label>
      <input type="text" aria-label={custom+' HEX'} autoComplete="off" spellCheck={false}
        value={hex??current.toUpperCase()} maxLength={7} aria-invalid={hex!==null&&!parseHex(hex)}
        onFocus={event=>event.target.select()}
        onChange={event=>{
          const raw=event.target.value
          setHex(raw)
          // Apply a complete text color immediately. Three digits may still be a partial edit.
          if(channel==='ink'&&/^#?[a-f0-9]{6}$/i.test(raw)){
            const value=parseHex(raw)!
            if(value!==look.ink&&select(value))beforeEdit.current??=look.ink
          }
        }}
        onBlur={()=>{
          const value=hex===null?null:parseHex(hex)
          if(value&&value!==(channel==='ink'?look.ink:current.toLowerCase()))select(value)
          beforeEdit.current=null
          setHex(null)
        }}
        onKeyDown={event=>{
          if(event.key==='Enter'&&hex!==null&&parseHex(hex))event.currentTarget.blur()
          if(event.key==='Escape'&&hex!==null){
            event.preventDefault()
            event.stopPropagation()
            if(beforeEdit.current!==null)select(beforeEdit.current)
            beforeEdit.current=null
            setHex(null)
          }
        }}/>
      {canSample&&<button type="button" className="look-sampler" title={t('Pick a color from the screen')}
        aria-label={t('Pick a color from the screen')+' · '+label} onClick={pick}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="m10 7 7 7m-5-5 5-5a2.1 2.1 0 0 1 3 3l-5 5m-4-2-7 7-1 4 4-1 7-7"/>
        </svg>
      </button>}
      <input id={'color-'+channel} type="color" aria-label={custom} value={current} onChange={event=>select(event.target.value)}/>
    </div>
    {channel!=='accent'&&theme.low&&<div className="color-warning" role="status" aria-label={label}>
      {t('Low text contrast')}<button type="button" onClick={()=>save({ink:'auto'})}>{t('Use automatic text color')}</button>
    </div>}
  </fieldset>
}

export function ThemeSample({look}:{look:Look}){
  const {accent,surface,ink}=palette(look)
  return <span aria-hidden="true" className="theme-sample" data-choice={look.typeface}
    style={{'--sample-accent':accent,backgroundColor:surface,color:ink} as CSSProperties}>
    <b>Aa</b>
    <svg viewBox="0 0 80 46" fill="none" preserveAspectRatio="xMaxYMid slice">
      {Array.from({length:9},(_,i)=><path key={i} d={ribbon(look.surface,i)}/>)}
    </svg>
  </span>
}

function ribbon(surface:string,i:number) {
  switch(surface){
    case 'slate':return 'M15 '+(48+i*4)+' 65 '+(-4+i*4)+' 90 '+(16+i*4)
    case 'black':return 'M30 '+(52-i*3)+' H'+(48-i*2)+' l17 -16 V-3'
    case 'coffee':return 'M'+(28+i*4)+' 49 Q'+(18+i*5)+' 13 83 '+(4+i*3)
    case 'plum':return 'M40 48 Q'+(95-i*5)+' '+(10-i*2)+' 56 -4 Q35 '+(24+i*3)+' 84 39'
    case 'paper':return 'M30 '+(23+i*3)+' Q55 '+(43+i*3)+' 83 '+(-8+i*4)
    default:return 'M20 '+(52-i*2)+' C53 54 46 '+(-17+i*3)+' 90 '+(8+i*4)
  }
}
