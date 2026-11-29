'use client'

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { formatSize, formats, type Format, type ImageModelId } from '../../lib/image-formats'
import { outputSize, type Resolution } from '../../lib/image-settings'

function RatioIcon({ format }: { format: Format }) {
  const [w, h] = format === 'Auto' ? [1, 1] : format.split(':').map(Number)
  const scale = 15 / Math.max(w, h)
  return <i aria-hidden="true" className="format-icon" style={{
    width: w * scale, height: h * scale, borderStyle: format === 'Auto' ? 'dashed' : 'solid'
  }} />
}

export function FormatPicker({ model, value, resolution, onChange, disabled }: {
  model: ImageModelId; value: Format; resolution: Resolution; onChange: (format: Format) => void; disabled: boolean
}) {
  const options = formats.filter(f => formatSize(model, f))
  return <SettingPicker label="Aspect ratio" options={options} value={value} onChange={onChange} disabled={disabled}
    icon={f => <RatioIcon format={f} />} detail={f => {
      const size = formatSize(model, f)
      return !size || size === 'reference' ? 'Reference or square' : outputSize(size, resolution).join(' × ')
    }} />
}

export function SettingPicker<T extends string>({label, options, value, onChange, disabled, display, icon, detail}: {
  label: string; options: readonly T[]; value: T; onChange: (value: T) => void; disabled: boolean
  display?: (value: T) => string; icon?: (value: T) => ReactNode; detail?: (value: T) => string
}) {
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
      aria-label={label + ': ' + (display?.(value) ?? value)} title={label} aria-haspopup="menu" aria-expanded={open}
      onClick={() => setOpen(!open)} onKeyDown={e => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setOpen(true) }
      }}>
      {icon?.(value)}{label === 'Quality' && <span aria-hidden="true" className="quality-mark">✧</span>}
      {display?.(value) ?? value}{!icon && <i aria-hidden="true" className="chevron" />}
    </button>
    {open && <div className={'format-panel' + (icon ? '' : ' setting-panel')} role="menu" aria-label={label} onKeyDown={navigate}>
      <div aria-hidden="true" className="format-heading">{label}</div>
      {options.map(format => {
        const name = display?.(format) ?? format
        return <button type="button" role="menuitemradio" aria-label={name} aria-checked={format === value}
          key={format} tabIndex={format === value ? 0 : -1} onClick={() => { onChange(format); close() }}>
          {icon && <span className="format-shape">{icon(format)}</span>}<strong>{name}</strong>
          {detail && <small>{detail(format)}</small>}
          <span className="format-check" aria-hidden="true">{format === value && '✓'}</span>
        </button>
      })}
    </div>}
  </div>
}
