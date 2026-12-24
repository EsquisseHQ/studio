'use client'
import { useCopy } from '../i18n'

import { useEffect, useRef, useState } from 'react'
import { elementKinds, maxReferences, type ElementKind, type Receipt, type ReferenceInfo } from '../../lib/types'
import { asset } from '../gallery'
import { importImage, saveImages, type LibraryImage } from './reference-library'
import { ReferenceIcon } from './reference-icon'

type Tab = 'Imports' | 'Elements' | 'Generations' | 'Favorites'
type Props = {
  userId: string | null
  images: LibraryImage[]; selected: ReferenceInfo[]; history: Receipt[]; disabled: boolean
  select: (refs: ReferenceInfo[]) => void; refresh: () => Promise<void>; preparing: (busy: boolean) => void
}

export function ReferencePicker({userId, images, selected, history, disabled, select, refresh, preparing}: Props) {
  const ui=useCopy()
  const [tab, setTab] = useState<Tab>()
  const [recent, setRecent] = useState(true)
  const [category, setCategory] = useState<ElementKind | 'All'>('All')
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [kind, setKind] = useState<ElementKind>('Character')
  const [source, setSource] = useState('')
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')
  const root = useRef<HTMLDivElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const upload = useRef<HTMLInputElement>(null)
  const elementFile = useRef<HTMLInputElement>(null)
  const operation = useRef(false)

  useEffect(() => {
    if (!tab) return
    function outside(e: PointerEvent) {
      if (!root.current?.contains(e.target as Node)) setTab(undefined)
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') { setTab(undefined); opener.current?.focus() }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape) }
  }, [tab])

  function open(next: Tab, button: HTMLButtonElement) {
    opener.current = button
    setTab(tab === next ? undefined : next); setCreating(false); setError('')
  }
  function toggle(image: LibraryImage) {
    setError('')
    if (selected.some(ref => ref.id === image.id)) { select(selected.filter(ref => ref.id !== image.id)); return }
    if (selected.length >= maxReferences) { setError('Remove a reference to add another.'); return }
    const {id, name, kind, digest} = image
    select([...selected, {id, name, kind, digest}])
  }
  async function perform(action: () => Promise<void>) {
    if (operation.current) return
    operation.current = true; preparing(true); setWorking(true); setError('')
    try { await action() }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not save this image.') }
    finally { operation.current = false; preparing(false); setWorking(false) }
  }
  async function importFiles(files: File[], forElement: boolean) {
    const added: LibraryImage[] = []
    for (const file of files) added.push(await importImage(file, file.name))
    await saveImages(added, userId); await refresh()
    if (forElement) setSource(added[0].id)
    else {
      const available = maxReferences - selected.length
      select([...selected, ...added.slice(0, available).map(({id,name,kind,digest}) => ({id,name,kind,digest}))])
      if (added.length > available) setError('All imports were saved. Up to four references can be attached at once.')
    }
  }
  function pickFiles(input: HTMLInputElement, forElement = false) {
    const files = Array.from(input.files ?? [])
    input.value = ''
    if (files.length) void perform(() => importFiles(files, forElement))
  }
  async function saveElement() {
    const image = images.find(item => item.id === source)
    if (!image || !name.trim()) return
    const element: LibraryImage = {...image, id:crypto.randomUUID(), origin:'element', favorite:false, name:name.trim(), kind, created:Date.now()}
    await saveImages([element], userId); await refresh()
    setCategory('All'); setCreating(false); toggle(element)
  }
  async function importRender(r: Receipt) {
    const response = await fetch(asset('image', r.id))
    if (!response.ok) throw new Error('This render is no longer available.')
    const image = await importImage(await response.blob(), r.prompt)
    image.id = r.id; image.origin = 'render'
    return image
  }
  const shown = images.filter(item => {
    if (tab === 'Favorites') return item.favorite
    if (tab === 'Elements') return item.origin === 'element' && (category === 'All' || category === item.kind)
    return item.origin === 'upload' && (!recent || item.created >= Date.now() - 30 * 86400000)
  })
  const byId = new Map(images.map(image => [image.id, image]))
  const cards = tab === 'Generations'
    ? history.map(render => ({id:render.id, name:render.prompt, src:asset('image',render.id), image:byId.get(render.id), render}))
    : shown.map(image => ({id:image.id, name:image.name, src:image.data, image, render:undefined}))
  async function useCard(card: typeof cards[number], action: 'select' | 'favorite') {
    const image = card.image ?? (card.render && await importRender(card.render))
    if (!image) return
    if (action === 'favorite' || !card.image) {
      await saveImages([action === 'favorite' ? {...image, favorite:!image.favorite} : image], userId)
      await refresh()
    }
    if (action === 'select') toggle(image)
  }
  const sources = images.filter(item => item.origin !== 'element')
  return <div className="reference-controls" ref={root}>
    {(['Imports', 'Elements'] as const).map((target, i) =>
      <button key={target} type="button" disabled={disabled || working} title={i ? ui("Elements") : ui("References")}
        aria-label={i ? ui("Elements") : ui("References")} aria-expanded={tab === target} aria-controls="reference-picker"
        onClick={e => open(target, e.currentTarget)}>{i ? '@' : '+'}</button>)}
    {tab && !disabled && <section id="reference-picker" className="reference-panel" aria-label={ui("Reference library")}
      onKeyDown={e => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') e.preventDefault() }}>
      <header>
        {(['Imports','Elements','Generations','Favorites'] as Tab[]).map(t => <button type="button" key={t} aria-pressed={tab === t}
          onClick={() => { setTab(t); setCreating(false); setError('') }}>{t}</button>)}
        <button type="button" aria-label={ui("Close reference library")} onClick={() => { setTab(undefined); opener.current?.focus() }}>×</button>
      </header>
      <div className="reference-inner">
        <div className="reference-subnav">{tab === 'Imports' ? <>{['Recent','All'].map((label,i) =>
          <button key={label} type="button" aria-pressed={recent === !i} onClick={() => setRecent(!i)}>{label}</button>)}</>
          : <strong>{tab === 'Elements' ? ui("My elements") : tab === 'Favorites' ? ui("My favorites") : ui("My renders")}</strong>}</div>
        <div className="reference-content">
          {tab === 'Elements' && !creating && <div className="element-categories">{(['All',...elementKinds] as const).map(k =>
            <button key={k} type="button" aria-pressed={category === k} onClick={() => setCategory(k)}><ReferenceIcon name={k} />{k === 'All' ? k : k + 's'}</button>)}</div>}
          {creating ? <div className="element-editor">
            <label>{ui("Name")}<input maxLength={100} value={name} onChange={e => setName(e.target.value)} autoFocus /></label>
            <label>{ui("Category")}<select value={kind} onChange={e => setKind(e.target.value as ElementKind)}>{elementKinds.map(k => <option key={k}>{k}</option>)}</select></label>
            <label>{ui("Reference image")}<select value={source} onChange={e => setSource(e.target.value)}><option value="">{ui("Choose an image")}</option>
              {sources.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
            <button type="button" disabled={working} onClick={() => elementFile.current?.click()}>{ui("Upload image")}</button>
            <button type="button" onClick={() => setCreating(false)}>{ui("Cancel")}</button>
            <button className="save-element" type="button" disabled={working || !source || !name.trim()} onClick={() => void perform(saveElement)}>{ui("Save element")}</button>
          </div> : <div className="reference-grid">
            {(tab === 'Imports' || tab === 'Elements') && <button type="button" className="reference-add" disabled={working} onClick={() => {
              if (tab === 'Imports') upload.current?.click()
              else { setSource(selected.find(ref => sources.some(s => s.id === ref.id))?.id ?? ''); setName(''); setKind(category === 'All' ? 'Character' : category); setCreating(true) }
            }}><span aria-hidden="true">{tab === 'Imports' ? '↑' : '+'}</span>{tab === 'Imports' ? ui("Upload media") : ui("New element")}</button>}
            {cards.map(card => <div className="reference-card" key={card.id}>
              <button type="button" className="reference-select" disabled={working} aria-pressed={selected.some(ref => ref.id === card.id)}
                onClick={() => void perform(() => useCard(card, 'select'))}><img src={card.src} alt="" loading="lazy"/><small>{card.name}</small></button>
              <button type="button" className="reference-heart" disabled={working} aria-pressed={!!card.image?.favorite}
                aria-label={'Favorite ' + card.name} title={card.image?.favorite ? ui("Remove from Favorites") : ui("Add to Favorites")}
                onClick={() => void perform(() => useCard(card, 'favorite'))}><ReferenceIcon name="Heart" filled={card.image?.favorite} /></button>
            </div>)}
            {!cards.length && <p>{tab === 'Favorites' ? ui("Use the heart on an image to save it here.") : tab === 'Imports' ? ui("Import an image to use it as a reference.") :
              tab === 'Elements' ? ui("Save a character, location or prop to reuse it in your images.") : ui("Your generated images will appear here.")}</p>}
          </div>}
        </div>
        {error && <p role="alert" className="reference-message">{error}</p>}
        {working && <p role="status" className="reference-message">{ui("Preparing image…")}</p>}
      </div>
    </section>}
    <input type="file" hidden multiple accept="image/png,image/jpeg,image/webp" ref={upload} aria-label={ui("Import reference images")} onChange={e => pickFiles(e.currentTarget)} />
    <input type="file" hidden accept="image/png,image/jpeg,image/webp" ref={elementFile} aria-label={ui("Upload element image")} onChange={e => pickFiles(e.currentTarget,true)} />
  </div>
}
