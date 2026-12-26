'use client'

import { useCopy } from '../i18n'
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { formatSize, formats, type Format, type ImageModelId } from '../../lib/image-formats'
import { isNanoRoute } from '../../lib/nano-routes'
import { isFalModel, falModels, falDimensions } from '../../lib/fal-models'
import { outputSize, type Resolution } from '../../lib/image-settings'

function RatioIcon({ format }: { format: Format }) {
  const [w, h] = format === 'Auto' ? [1, 1] : format.split(':').map(Number)
  const scale = 15 / Math.max(w, h)
  return <i aria-hidden="true" className="format-icon" style={{
    width: w * scale, height: h * scale, borderStyle: format === 'Auto' ? 'dashed' : 'solid'
  }} />
}

type SettingLabel = 'Aspect ratio' | 'Resolution' | 'Quality' | 'Background' | 'File format' | 'Reasoning effort'
function SettingIcon({label, value}: {label: SettingLabel; value: string}) {
  let mark: ReactNode
  switch (label) {
    case 'Resolution':
      mark = <><path d="m3 8 4-5h10l4 5-9 12Z"/><path d="M3 8h18M8 8l4 12 4-12"/></>
      break
    case 'Quality':
      mark = <><path d="m10 3 2.2 6.2L18 12l-5.8 2.5L10 21l-2.2-6.5L2 12l5.8-2.8Z"/><path d="M18 3v5m-2.5-2.5h5"/></>
      break
    case 'Background':
      mark = <><rect x="3" y="3" width="18" height="18" rx="3"/>
        {value === 'Transparent' ? <path fill="currentColor" stroke="none" d="M5 5h4v4H5zm8 0h4v4h-4zM9 9h4v4H9zm8 0h2v4h-2zM5 13h4v4H5zm8 0h4v4h-4zM9 17h4v2H9z"/> :
          value === 'Opaque' ? <rect x="6" y="6" width="12" height="12" rx="1" fill="currentColor" stroke="none"/> :
          <path d="M5 18 18 5v11a2 2 0 0 1-2 2Z" fill="currentColor" stroke="none"/>}</>
      break
    case 'File format':
      mark = <><path d="M6 3h8l4 4v14H6zM14 3v5h4"/><path d="M9 13h6m-6 4h4"/></>
      break
    case 'Reasoning effort':
      mark = <><path d="M4 19v-5m6 5V9m6 10V4" strokeWidth="2.6"/></>
      break
    default: return null
  }
  return <svg className="setting-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{mark}</svg>
}

export function FormatPicker({ model, value, resolution, onChange, disabled }: {
  model: ImageModelId; value: Format; resolution: Resolution; onChange: (format: Format) => void; disabled: boolean
}) {
  const options = formats.filter(f => formatSize(model, f))
  return <SettingPicker label="Aspect ratio" options={options} value={value} onChange={onChange} disabled={disabled}
    icon={f => <RatioIcon format={f} />} detail={f => {
      if (model==='muse-image-2.0' && f==='Auto') return 'Automatic framing'
      if (isNanoRoute(model)) return f === 'Auto' ? 'Automatic framing' : resolution
      if (isFalModel(model)) {
        if (falModels[model].family === 'banana') return f === 'Auto' ? 'Automatic framing' : resolution
        const {width,height} = falDimensions(f,resolution)
        return width + ' × ' + height
      }
      const size = formatSize(model, f)
      return !size || size === 'reference' ? 'Reference or square' : outputSize(size, resolution).join(' × ')
    }} />
}

export function SettingPicker<T extends string>({label, options, value, onChange, disabled, display, icon, detail}: {
  label: SettingLabel; options: readonly T[]; value: T; onChange: (value: T) => void; disabled: boolean
  display?: (value: T) => string; icon?: (value: T) => ReactNode; detail?: (value: T) => string | undefined
}) {
  const ui=useCopy()
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    root.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus()
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  function close() {
    setOpen(false)
    trigger.current?.focus()
  }
  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') { event.preventDefault(); close(); return }
    const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End']
    if (!keys.includes(event.key)) return
    event.preventDefault()
    const options = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button'))
    const position = options.indexOf(document.activeElement as HTMLButtonElement)
    let next = position + (event.key === 'ArrowUp' ? -1 : 1)
    if (event.key === 'Home') next = 0
    if (event.key === 'End') next = options.length - 1
    options[(next + options.length) % options.length]?.focus()
  }
  return <div className="format-picker" ref={root} onBlur={e => {
    if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false)
  }}>
    <button ref={trigger} type="button" className="model-trigger format-trigger" disabled={disabled}
      aria-label={ui(label) + ': ' + ui(display?.(value) ?? value)} title={ui(label)} aria-haspopup="menu" aria-expanded={open}
      onClick={() => setOpen(!open)} onKeyDown={e => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setOpen(true) }
      }}>
      {icon ? icon(value) : <SettingIcon label={label} value={value}/>}
      {ui(display?.(value) ?? value)}
    </button>
    {open && <div className={'format-panel' + (icon ? '' : ' setting-panel')} role="menu" aria-label={ui(label)} onKeyDown={navigate}>
      <div aria-hidden="true" className="format-heading">{ui(label)}</div>
      {options.map(format => {
        const name = ui(display?.(format) ?? format)
        return <button type="button" role="menuitemradio" aria-label={name} aria-checked={format === value}
          key={format} tabIndex={format === value ? 0 : -1} onClick={() => { onChange(format); close() }}>
          <span className="format-shape">{icon ? icon(format) : <SettingIcon label={label} value={format}/>}</span><strong>{name}</strong>
          {detail?.(format) && <small>{ui(detail(format)??'')}</small>}
          <span className="format-check" aria-hidden="true">{format === value && '✓'}</span>
        </button>
      })}
    </div>}
  </div>
}
