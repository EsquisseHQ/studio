'use client'

import { useEffect, useRef, useState } from 'react'
import { authClient } from '../../lib/auth-client'
import { displayReceipt, fileFormats, fluxRate, money, type FileFormat, type Format, type Outcome, type Quote, type Receipt, type ReferenceInfo } from '../../lib/types'
import { formatSize } from '../../lib/image-formats'
import { FormatPicker, SettingPicker } from './format-picker'
import { compatibleSettings, defaults, imageCapabilities, type ImageSettings } from '../../lib/image-settings'
import { Navigation } from '../navigation'
import { examples, GalleryCard, ImageDetails, renderItem, type GalleryItem } from '../gallery'
import './creation.css'
import { ReferencePicker } from './reference-picker'
import { ModelPicker } from './model-picker'
import { loadLibrary, type LibraryImage } from './reference-library'

type StudioQuote = Quote & { missingKey?: boolean; publicDemo?: boolean }
type Saved = { quoteId: string; prompt: string; format: Format; fileFormat?: FileFormat; model?: 'demo' | 'flux'; references?: ReferenceInfo[]; settings?: ImageSettings }
const qualityDetail = { Auto:'Choose detail for this resolution', Low:'Soft detail', Medium:'Balanced detail',
  High:'Natural detail', 'Very high':'Sharper edges', Max:'Strongest detail and finest encoding' }
async function post<T>(action: string, data: unknown): Promise<T> {
  const res = await fetch('/api/studio/' + action, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
  const body = await res.json()
  if (!res.ok) throw new Error(body.error || 'Connection interrupted.')
  return body
}
const historyPrefix = 'esquisse.gallery.v1.'
type Filter = 'all' | 'mine' | 'examples'
const filterLabels = { all: 'All images', mine: 'My renders', examples: 'Examples' } as const
const inspiration = ['portrait', 'concrete', 'iris', 'coupe'].map(id => examples.find(item => item.id === id)!)
function recentFirst(a: Receipt, b: Receipt) { return b.createdAt.localeCompare(a.createdAt) }

export default function Studio({ fluxAvailable }: { fluxAvailable: boolean }) {
  const {data, isPending, error} = authClient.useSession()
  if (isPending) return <><Navigation /><main aria-busy="true" aria-label="Image Studio" /></>
  if (error && error.status !== 503) return <><Navigation /><main><p role="alert">Could not load your session. Refresh to try again.</p></main></>
  const userId = data?.user.id ?? null
  return <Workspace key={userId ?? 'guest'} userId={userId} fluxAvailable={fluxAvailable} />
}

function Workspace({userId, fluxAvailable}: {userId:string | null; fluxAvailable:boolean}) {
  const storageKey = userId ? 'esquisse.account.attempt.' + userId : 'esquisse.attempt.v1'
  const [prompt, setPrompt] = useState('')
  const [images, setImages] = useState<LibraryImage[]>([])
  const [references, setReferences] = useState<ReferenceInfo[]>([])
  const [preparing, setPreparing] = useState(false)
  async function refreshLibrary() { setImages(await loadLibrary(userId)) }
  useEffect(() => { refreshLibrary().catch(() => setError('The image reference library is unavailable.')) }, [])
  const attachments = references.map(ref => images.find(i => i.id === ref.id && i.digest === ref.digest))
  const [preferredFormat, setFormat] = useState<Format>('1:1')
  const [fileFormat, setFileFormat] = useState<FileFormat>('png')
  const [model, setModel] = useState<'demo' | 'flux'>(fluxAvailable ? 'flux' : 'demo')
  const live = model === 'flux'
  const caps = imageCapabilities[model]
  const [preferredSettings, setSettings] = useState<ImageSettings>(defaults)
  const {quality, resolution, background, count} = compatibleSettings(model, fileFormat, preferredSettings)
  function changeSetting<K extends keyof ImageSettings>(key: K, value: ImageSettings[K]) {
    setSettings({quality, resolution, background, count, [key]:value})
  }
  const format = formatSize(model, preferredFormat) ? preferredFormat : '1:1'
  const [quote, setQuote] = useState<StudioQuote>()
  const [history, setHistory] = useState<Receipt[]>([])
  const [filter, setFilter] = useState<Filter>('mine')
  const [dense, setDense] = useState(false)
  const [detail, setDetail] = useState<GalleryItem>()
  const [panel, setPanel] = useState<'filter' | 'view' | null>(null)
  const toolbar = useRef<HTMLDivElement>(null)
  const [reload, setReload] = useState(0)
  const [busy, setBusy] = useState(false)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [tracked, setTracked] = useState('')
  const [retryId, setRetryId] = useState('')
  const [progress, setProgress] = useState('')
  const lock = useRef(false)
  const input = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (!panel) return
    function outside(e: PointerEvent) {
      if (!toolbar.current?.contains(e.target as Node)) setPanel(null)
    }
    function escape(e: KeyboardEvent) {
      if (e.key !== 'Escape') return
      toolbar.current?.querySelector<HTMLButtonElement>('[aria-expanded="true"]')?.focus()
      setPanel(null)
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [panel])

  function remember(result: Receipt) {
    const batch = [result, ...(result.variations ?? [])]
    const ids = new Set(batch.map(item => item.id))
    setHistory(items => [...batch, ...items.filter(r => !ids.has(r.id))].sort(recentFirst))
    if (userId) return
    try { for (const item of batch) localStorage.setItem(historyPrefix + item.id, JSON.stringify(item)) }
    catch { setError('Browser storage is full. Download the image to keep this render.') }
  }
  useEffect(() => {
    if (userId) {
      const controller = new AbortController()
      fetch('/api/studio/gallery', {cache:'no-store', signal:controller.signal}).then(async res => {
        if (!res.ok) throw Error()
        const saved: Receipt[] = await res.json()
        if (!controller.signal.aborted) setHistory(current => {
          const items = new Map([...saved, ...current].map(r => [r.id, r]))
          return Array.from(items.values()).sort(recentFirst)
        })
      }).catch(() => { if (!controller.signal.aborted) setError('Your saved images could not be loaded. Refresh to try again.') })
      return () => controller.abort()
    }
    function sync() {
      const items: Receipt[] = []
      for (const key of Object.keys(localStorage)) {
        if (!key.startsWith(historyPrefix)) continue
        try {
          const r = JSON.parse(localStorage.getItem(key) || 'null')
          if (r?.id && r.quote && typeof r.prompt === 'string' && typeof r.createdAt === 'string') items.push(displayReceipt(r))
        } catch { continue }
      }
      setHistory(items.sort(recentFirst))
    }
    function onStorage(e: StorageEvent) { if (!e.key || e.key.startsWith(historyPrefix)) sync() }
    try { sync() } catch { setError('Local history is unavailable.') }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])
  useEffect(() => {
    try {
      const raw = (userId ? sessionStorage : localStorage).getItem(storageKey)
      if (raw) {
        const saved: Saved = JSON.parse(raw)
        setModel(saved.model || 'demo'); setFormat(saved.format); setPrompt(saved.prompt); setTracked(saved.quoteId)
        setFileFormat(saved.fileFormat ?? 'png')
        setSettings(saved.settings ?? defaults)
        setReferences(saved.references ?? [])
      }
    } catch { setError('Local storage is unavailable.') }
    const params = new URLSearchParams(window.location.search)
    if (params.get('view') === 'mine') setFilter('mine')
    const requested = params.get('model')
    if (requested === 'demo' || requested === 'flux') {
      setModel(requested)
    }
    setReady(true)
  }, [])
  useEffect(() => {
    if (!tracked) return
    let active = true
    let timer: ReturnType<typeof setTimeout>
    let polls = 0
    async function check() {
      try {
        const result = await post<Outcome>('status', { quoteId: tracked })
        if (!active) return
        if ('state' in result) {
          setProgress(result.message)
          if (result.state === 'pending' && ++polls < 90) {
            timer = setTimeout(check, 1600)
            return
          }
          if (result.state === 'pending') setRetryId(tracked)
        } else {
          remember(result); setProgress(''); setRetryId('')
        }
      } catch (err) {
        if (!active) return
        setProgress(''); setError(err instanceof Error ? err.message : 'Status check interrupted.')
        setRetryId(tracked)
      }
      setTracked('')
    }
    void check()
    return () => { active = false; clearTimeout(timer) }
  }, [tracked])
  useEffect(() => {
    if (!ready) return
    let active = true
    setQuote(undefined)
    post<StudioQuote>('quote', { userId, format, model, fileFormat, references, settings:{quality, resolution, background, count} }).then(q => { if (active) setQuote(q) })
      .catch(() => { if (active) setError('The price is unavailable. Try again to refresh it.') })
    return () => { active = false }
  }, [format, model, fileFormat, references, reload, ready, quality, resolution, background, count])

  async function run() {
    if (lock.current || tracked || preparing || attachments.includes(undefined) || !price || price.missingKey || !prompt.trim()) return
    lock.current = true
    setBusy(true)
    setFilter('mine')
    window.scrollTo({ top: 0 })
    setError('')
    setProgress(''); setRetryId('')
    const saved: Saved = { quoteId: price.id, prompt: prompt.trim(), format, fileFormat, model, references, settings:price.settings }
    try {
      const storage = userId ? sessionStorage : localStorage
      storage.setItem(storageKey, JSON.stringify(saved))
      const result = await post<Outcome>('generate', {...saved, images:attachments.map(item => item!.data.split(',')[1])})
      if ('state' in result) {
        setProgress(result.message)
        if (result.state === 'pending') setTracked(result.id)
      } else { remember(result) }
      setQuote(undefined)
      setReload(value => value + 1)
    } catch (err) { setError(err instanceof Error ? err.message : 'Generation interrupted.'); setRetryId(saved.quoteId) }
    finally { lock.current = false; setBusy(false) }
  }
  const quotedRefs = quote?.references ?? []
  const sameRefs = quotedRefs.length === references.length && references.every((ref,i) => ref.id === quotedRefs[i].id && ref.digest === quotedRefs[i].digest)
  const sameSettings = quote?.settings?.quality === quality && quote.settings.resolution === resolution &&
    quote.settings.background === background && quote.settings.count === count
  const price = quote?.format === format && quote.fileFormat === fileFormat && (quote.rate === fluxRate) === live && sameRefs && sameSettings ? quote : undefined
  const running = busy || Boolean(tracked)
  const formatted = (cents: number) => money(cents, price?.currency)
  function chooseModel(next: 'demo' | 'flux') {
    setSettings(compatibleSettings(next, fileFormat, {quality, resolution, background, count}))
    setFormat(formatSize(next, format) ? format : '1:1')
    setModel(next); setError(''); setProgress('')
  }
  function navigate(next: Filter) {
    setFilter(next); setPanel(null); window.scrollTo({ top: 0 })
  }
  const cards: GalleryItem[] = [
    ...(filter === 'examples' ? [] : history.map(renderItem)),
    ...(filter === 'mine' ? [] : examples)
  ]
  return <>
    <Navigation />
    <main className="image-workspace" aria-label="Image Studio">
      <div className="creation-body">
      <div className="creation-toolbar" ref={toolbar} onBlur={e => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setPanel(null)
      }}>
        <button className="active-filter" title={filter === 'all' ? 'Choose a filter' : 'Clear filter'} onClick={() => filter === 'all' ? setPanel('filter') : navigate('all')}>
          {filterLabels[filter]} {filter !== 'all' && <span aria-hidden="true">×</span>}
        </button>
        <div className="gallery-controls">
          <button aria-expanded={panel === 'filter'} aria-controls="creation-filters" onClick={() => setPanel(panel === 'filter' ? null : 'filter')}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h8m4 0h6M3 17h4m4 0h10"/><circle cx="13" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>Filter</button>
          <button aria-expanded={panel === 'view'} aria-controls="creation-view" onClick={() => setPanel(panel === 'view' ? null : 'view')}>
            <i className="grid-icon" aria-hidden="true" /> View</button>
          <div id="creation-filters" hidden={panel !== 'filter'} className="gallery-options" role="group" aria-label="Filter gallery">
            {(Object.keys(filterLabels) as Filter[]).map(id => <button key={id} aria-pressed={filter === id} onClick={() => navigate(id)}>{filterLabels[id]}</button>)}
          </div>
          <div id="creation-view" hidden={panel !== 'view'} className="gallery-options" role="group" aria-label="Gallery density">
            <button aria-pressed={!dense} onClick={() => { setDense(false); setPanel(null) }}>Comfortable grid</button>
            <button aria-pressed={dense} onClick={() => { setDense(true); setPanel(null) }}>Compact grid</button>
          </div>
        </div>
      </div>
      <section className={'gallery' + (dense ? ' dense' : '')} aria-label="Image gallery">
        {running && filter !== 'examples' && <div className="queue-tile" role="status"><i /><strong>Generating image</strong><span>{live ? 'FLUX 1.1 [pro]' : 'Esquisse Demo'}</span></div>}
        {cards.map(item => <GalleryCard key={item.id} item={item} open={() => setDetail(item)} />)}
      </section>
      {!cards.length && !running && <div className="creation-empty">
        <div className="study-fan" aria-label="Example prompts">{inspiration.map(item =>
          <button key={item.id} title={item.title} aria-label={'Explore ' + item.title} onClick={() => setDetail(item)}>
            <img src={item.image} alt="" />
          </button>)}</div>
        <h1>Know the price<br />before you create.</h1>
      </div>}
      </div>
    </main>
    <form className="dock creation-dock" aria-label="Create an image" onSubmit={e => { e.preventDefault(); void run() }}>
      <div className="prompt-row">{Boolean(references.length) && <div className="attached-refs" aria-label="Attached references">{references.map((ref,i) =>
        <button type="button" key={ref.id} disabled={running || preparing} title={'Remove ' + ref.name} aria-label={'Remove ' + ref.name}
          onClick={() => setReferences(current => current.filter(r => r.id !== ref.id))}>
          {attachments[i] && <img src={attachments[i].data} alt="" />}<span>{ref.kind === 'Image' ? '' : '@'}{ref.name}</span> ×</button>)}</div>}
        <textarea ref={input} id="prompt" aria-label="Description"
        value={prompt} maxLength={2000} disabled={running || !ready} onChange={e => setPrompt(e.target.value)}
        placeholder={live ? 'Describe the image you want to create…' : references.length ? 'Describe the lighting or framing for your reference…' : 'Describe the lighting or framing for the demo perfume photo…'}/></div>
      <div className="dock-tools"><ReferencePicker userId={userId} images={images} selected={references} history={history} disabled={running || !ready}
        select={setReferences} refresh={refreshLibrary} preparing={setPreparing} />
        <ModelPicker value={model} onChange={chooseModel} disabled={running || !ready} fluxAvailable={fluxAvailable} />
        <FormatPicker value={format} resolution={resolution} onChange={setFormat} model={model} disabled={running || !ready} />
        <SettingPicker label="File format" options={fileFormats} value={fileFormat} onChange={next => {
          setFileFormat(next); setSettings(compatibleSettings(model, next, {quality, resolution, background, count}))
        }} display={f => f.toUpperCase()} disabled={running || !ready} />
        {caps.quality.length > 1 && <SettingPicker label="Quality" options={caps.quality} value={quality}
          onChange={v => changeSetting('quality', v)} disabled={running || !ready} detail={v => qualityDetail[v]} />}
        {caps.resolution.length > 1 && <SettingPicker label="Resolution" options={caps.resolution} value={resolution}
          onChange={v => changeSetting('resolution', v)} disabled={running || !ready}
          detail={v => v === '1K' ? 'Default size for this aspect ratio' : v === '2K' ? '2048 px on the long edge' : '3840 px on the long edge'} />}
        {caps.background.length > 1 && <SettingPicker label="Background" options={caps.background.filter(v => v !== 'Transparent' || fileFormat !== 'jpeg')}
          value={background} onChange={v => changeSetting('background', v)} disabled={running || !ready}
          detail={v => v === 'Auto' ? 'Keep the source background' : v === 'Opaque' ? 'Flatten transparency to white' : 'Cutout sample or clear reference canvas'} />}
        {caps.maxCount > 1 && <div className="image-count" role="group" aria-label="Number of images">
          <button type="button" disabled={running || !ready || count === 1} aria-label="Fewer images" onClick={() => changeSetting('count', count - 1)}>−</button>
          <span aria-live="polite">{count}<small>/{caps.maxCount}</small></span>
          <button type="button" disabled={running || !ready || count === caps.maxCount} aria-label="More images" onClick={() => changeSetting('count', count + 1)}>+</button>
        </div>}
      </div>
      <button className="generate" disabled={!price || price.missingKey || preparing || attachments.includes(undefined) || running || !prompt.trim()}>
        <span>{running ? 'Generating…' : count > 1 ? 'Generate ' + count : 'Generate'}</span><b>{live ? (price ? formatted(price.providerCents) : '…') : 'Free demo'}</b>
      </button>
      {error && <p className="notice" role="alert">{error} <button type="button" onClick={() => { setError(''); setQuote(undefined); setReload(n => n + 1) }}>Refresh price</button></p>}
      {progress && <p className="notice" role="status">{progress}</p>}
      {references.length > 1 && <p className="notice">Your references are combined into one image in the order shown.</p>}
      {attachments.includes(undefined) && <p className="notice">A saved reference is unavailable in this browser. Remove it to generate.</p>}
      {retryId && !running && <button type="button" className="notice" onClick={() => { setError(''); setTracked(retryId); setRetryId('') }}>Check last attempt</button>}
      {price?.publicDemo && <p className="notice">{live ? 'Choose Esquisse Demo to generate a free image.' : 'Download your image and receipt to keep them. Demo files are temporary.'}</p>}
      {price?.missingKey && !price.publicDemo && <p className="notice">To use FLUX, set BFL_API_KEY in .env.local. You can use Esquisse Demo for free.</p>}
    </form>
    {detail && <ImageDetails item={detail} close={() => setDetail(undefined)} running={running} reuse={() => {
      const r = detail.receipt
      if (r) { chooseModel(r.simulated ? 'demo' : 'flux'); setFormat(r.quote.format); setFileFormat(r.quote.fileFormat ?? 'png') }
      if (r) { setReferences(r.quote.references ?? []); setSettings(r.quote.settings ?? defaults) }
      setPrompt(detail.prompt); setDetail(undefined); requestAnimationFrame(() => input.current?.focus())
    }} />}
  </>
}
