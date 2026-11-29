'use client'

import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { models } from '../../lib/catalog'

const imageModels = models.filter(entry => entry.medium === 'image')
type ImageModel = typeof imageModels[number]
type Props = {
  value: ImageModel['id']
  onChange: (value: ImageModel['id']) => void
  disabled: boolean
  fluxAvailable: boolean
}

function ModelMark({ id }: { id: ImageModel['id'] }) {
  return id === 'demo'
    ? <img className="model-mark" src="/esquisse-logo.png" alt="" />
    : <span aria-hidden="true" className="model-mark flux-mark">F<span>×</span></span>
}

export function ModelPicker({ value, onChange, disabled, fluxAvailable }: Props) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const selected = imageModels.find(entry => entry.id === value)!
  const matches = imageModels.filter(entry =>
    [entry.name, entry.provider, entry.mode].join(' ').toLowerCase().includes(query.trim().toLowerCase()))

  useEffect(() => {
    if (!open) return
    search.current?.focus()
    function dismissOutside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', dismissOutside)
    return () => document.removeEventListener('pointerdown', dismissOutside)
  }, [open])

  function close() {
    setOpen(false)
    trigger.current?.focus()
  }

  function select(id: ImageModel['id']) {
    onChange(id)
    close()
  }

  function onPanelKey(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'Escape') {
      event.preventDefault()
      close()
    } else if (event.key === 'Enter' && event.target === search.current) {
      event.preventDefault()
      if (matches.length) select(matches[0].id)
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('.model-option'))
      if (!buttons.length) return
      const index = buttons.indexOf(event.target as HTMLButtonElement)
      const next = event.key === 'ArrowDown' ? index + 1 : (index < 0 ? buttons.length : index) - 1
      buttons[(next + buttons.length) % buttons.length].focus()
    }
  }

  return <div ref={root} className="model-picker" onBlur={event => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false)
  }}>
    <button ref={trigger} type="button" className="model-trigger" aria-label={'Model: ' + selected.name}
      disabled={disabled} aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? 'image-model-picker' : undefined}
      onClick={() => { setQuery(''); setOpen(!open) }}>
      <ModelMark id={value} />{selected.name}<i aria-hidden="true" className="chevron" />
    </button>
    {open && <section id="image-model-picker" role="dialog" aria-label="Image models" className="model-panel" onKeyDown={onPanelKey}>
      <label className="model-search">
        <span aria-hidden="true" className="model-search-icon" />
        <input ref={search} type="search" aria-label="Search models" placeholder="Search models"
          value={query} onChange={event => setQuery(event.target.value)} />
      </label>
      <div className="model-results">
        {matches.map(entry => <button type="button" className="model-option" key={entry.id}
          aria-pressed={entry.id === value} onClick={() => select(entry.id)}>
          <ModelMark id={entry.id} />
          <span className="model-copy"><strong>{entry.name}</strong>
            <small>{entry.id === 'demo' ? 'Free simulator for lighting and framing.' :
              fluxAvailable ? 'Generate images with Black Forest Labs.' : 'Generate images with your own BFL key.'}</small>
          </span>
          {entry.id === value && <span aria-hidden="true" className="model-check">✓</span>}
        </button>)}
        {matches.length === 0 && <p role="status">No models found.</p>}
      </div>
    </section>}
  </div>
}
