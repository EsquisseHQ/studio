'use client'
import { useCopy } from '../i18n'

import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { creationModels as imageModels, museModel, isStudioImage, type StudioModelId } from '../../lib/studio-image-models'
import { ModelMark } from './model-mark'
import { ModelChoices, type ModelRouting } from '../studio-provider'
import { RoutingIcon } from '../agent/auto-routing'

type ImageModel = typeof imageModels[number]
type Props = ({
  creation:true; value:ImageModel['id']; onChange:(value:ImageModel['id'])=>void
} | {
  creation?:false; value:StudioModelId; onChange:(value:StudioModelId)=>void
}) & {
  disabled: boolean
  routing?:ModelRouting
  include?: (id: StudioModelId) => boolean
}


export function ModelPicker(props: Props) {
  const {value,disabled,include,routing}=props
  const ui=useCopy()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const selected = imageModels.find(entry => entry.id === value)!
  const matches = imageModels.filter(entry =>
    (props.creation || (isStudioImage(entry.id) && (!include || include(entry.id)))) && entry.name.toLowerCase().includes(query.trim().toLowerCase()))
  const groups = [
    {title:ui('Popular models'),models:matches.filter(entry=>entry.id===museModel.id)},
    {title:ui('All models'),models:matches.filter(entry=>entry.id!==museModel.id)}
  ].filter(group=>group.models.length)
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
    if (props.creation) props.onChange(id)
    else if (isStudioImage(id)) props.onChange(id)
    close()
  }

  function onPanelKey(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'Escape') {
      event.preventDefault()
      close()
    } else if (event.key === 'Enter' && event.target === search.current) {
      event.preventDefault()
      if (groups.length) select(groups[0].models[0].id)
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('.route-mode,.model-option'))
      if (!buttons.length) return
      const index = buttons.indexOf(event.target as HTMLButtonElement)
      const next = event.key === 'ArrowDown' ? index + 1 : (index < 0 ? buttons.length : index) - 1
      buttons[(next + buttons.length) % buttons.length].focus()
    }
  }

  return <div ref={root} className="model-picker" onBlur={event => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false)
  }}>
    <button ref={trigger} type="button" className="model-trigger" aria-label={ui('Model')+': ' + (routing?.label??selected.name)}
      disabled={disabled} aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? 'image-model-picker' : undefined}
      onClick={() => { setQuery(''); setOpen(!open) }}>
      {routing?.mode?<><RoutingIcon name={routing.mode}/>{routing.label}</>:<><ModelMark id={value} />{selected.name}</>}
    </button>
    {open && <section id="image-model-picker" role="dialog" aria-label={ui("Image models")} className="model-panel" onKeyDown={onPanelKey}>
      <label className="model-search">
        <span aria-hidden="true" className="model-search-icon" />
        <input ref={search} type="search" aria-label={ui("Search models")} placeholder={ui("Search models")}
          value={query} onChange={event => setQuery(event.target.value)} />
      </label>
      <div className="model-results">
        {routing && !query.trim() && <ModelChoices routing={routing} close={close}/>}
        {groups.map(group => <div className="model-group" key={group.title} role="group" aria-label={group.title}>
          <h3>{group.title}</h3>
          {group.models.map(entry => <button type="button" className="model-option" key={entry.id}
          aria-pressed={!routing?.mode && entry.id === value} onClick={() => select(entry.id)}>
          <ModelMark id={entry.id} />
          <span className="model-option-copy"><strong>{entry.name}</strong>
            <small>{ui(entry.description)}</small>
          </span>
          {!routing?.mode && entry.id === value && <span aria-hidden="true" className="model-check">✓</span>}
          </button>)}
        </div>)}
        {matches.length === 0 && <p role="status">{ui("No models found.")}</p>}
      </div>
    </section>}
  </div>
}
