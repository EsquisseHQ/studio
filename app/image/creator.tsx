'use client'

import { useEffect, useRef, useState } from 'react'
import { displayReceipt, fileFormats, fluxRate, formats, money, type FileFormat, type Format, type Outcome, type Quote, type Receipt, type ReferenceInfo } from '../../lib/types'
import { Navigation } from '../navigation'
import { examples, GalleryCard, ImageDetails, renderItem, type GalleryItem } from '../gallery'
import './creation.css'
import { ReferencePicker } from './reference-picker'
import { loadLibrary, type LibraryImage } from './reference-library'

const storageKey = 'esquisse.attempt.v1'
type StudioQuote = Quote & { missingKey?: boolean; publicDemo?: boolean }
type Saved = { quoteId: string; prompt: string; format: Format; fileFormat?: FileFormat; model?: 'demo' | 'flux'; references?: ReferenceInfo[] }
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
  const [prompt, setPrompt] = useState('')
  const [images, setImages] = useState<LibraryImage[]>([])
  const [references, setReferences] = useState<ReferenceInfo[]>([])
  const [preparing, setPreparing] = useState(false)
  async function refreshLibrary() { setImages(await loadLibrary()) }
  useEffect(() => { refreshLibrary().catch(() => setError('The image reference library is unavailable.')) }, [])
  const attachments = references.map(ref => images.find(i => i.id === ref.id && i.digest === ref.digest))
  const [format, setFormat] = useState<Format>('1:1')
  const [fileFormat, setFileFormat] = useState<FileFormat>('png')
  const [model, setModel] = useState<'demo' | 'flux'>(fluxAvailable ? 'flux' : 'demo')
  const live = model === 'flux'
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
    setHistory(items => [result, ...items.filter(r => r.id !== result.id)].sort(recentFirst))
    try { localStorage.setItem(historyPrefix + result.id, JSON.stringify(result)) }
    catch { setError('Browser storage is full. Download the image to keep this render.') }
  }
  useEffect(() => {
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
      const raw = localStorage.getItem(storageKey)
      if (raw) {
        const saved: Saved = JSON.parse(raw)
        setModel(saved.model || 'demo'); setFormat(saved.format); setPrompt(saved.prompt); setTracked(saved.quoteId)
        setFileFormat(saved.fileFormat ?? 'png')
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
    post<StudioQuote>('quote', { format, model, fileFormat, references }).then(q => { if (active) setQuote(q) })
      .catch(() => { if (active) setError('The quote is unavailable. Refresh it to try again.') })
    return () => { active = false }
  }, [format, model, fileFormat, references, reload, ready])

  async function run() {
    if (lock.current || tracked || preparing || attachments.includes(undefined) || !price || price.missingKey || !prompt.trim()) return
    lock.current = true
    setBusy(true)
    setFilter('mine')
    window.scrollTo({ top: 0 })
    setError('')
    setProgress(''); setRetryId('')
    const saved: Saved = { quoteId: price.id, prompt: prompt.trim(), format, fileFormat, model, references }
    try {
      localStorage.setItem(storageKey, JSON.stringify(saved))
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
  const price = quote?.format === format && quote.fileFormat === fileFormat && (quote.rate === fluxRate) === live && sameRefs ? quote : undefined
  const running = busy || Boolean(tracked)
  const formatted = (cents: number) => money(cents, price?.currency)
  function chooseModel(next: 'demo' | 'flux') {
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
      <div className="dock-tools"><ReferencePicker images={images} selected={references} history={history} disabled={running || !ready}
        select={setReferences} refresh={refreshLibrary} preparing={setPreparing} />
        <div className="select-shell"><span aria-hidden="true">◈</span>
        <select aria-label="Model" value={model} disabled={running || !ready} onChange={e => chooseModel(e.target.value === 'flux' ? 'flux' : 'demo')}>
          <option value="demo">Esquisse Demo</option><option value="flux">FLUX 1.1 [pro]{fluxAvailable ? '' : ' · Key required'}</option></select></div>
        <div className="select-shell"><i className="ratio-icon" /><select aria-label="Format" value={format} disabled={running || !ready} onChange={e => setFormat(e.target.value as Format)}>
          {formats.map(f => <option key={f}>{f}</option>)}</select></div>
        <div className="select-shell"><select aria-label="File format" value={fileFormat} disabled={running || !ready} onChange={e => setFileFormat(e.target.value as FileFormat)}>
          {fileFormats.map(f => <option key={f} value={f}>{f.toUpperCase()}</option>)}</select></div>
        <details className="price"><summary aria-label="Price breakdown">Quote {price ? formatted(price.totalCents) : '…'} <span className="chevron" /></summary>
          <div className="price-body"><strong>{live ? 'Estimate before tax · USD' : 'Simulated quote'}</strong>
            <dl><div><dt>Provider</dt><dd>{price ? formatted(price.providerCents) : '—'}</dd></div>
              <div><dt>{live ? 'Simulated studio fee' : 'Esquisse fee'}</dt><dd>{price ? formatted(price.studioCents) : '—'}</dd></div>
              {!live && <div><dt>Simulated tax</dt><dd>{price ? formatted(price.taxCents) : '—'}</dd></div>}
              <div className="total"><dt>{live ? 'Estimated total before tax' : 'Simulated total'}</dt><dd>{price ? formatted(price.totalCents) : '—'}</dd></div></dl>
            <small>{live ? 'Your BFL account pays for generation. Esquisse collects $0.00.' : references.length ? 'This free demo adjusts your reference image.' : 'This demo uses the perfume photograph. You won’t be charged.'}</small>
          </div></details>
      </div>
      <button className="generate" disabled={!price || price.missingKey || preparing || attachments.includes(undefined) || running || !prompt.trim()}>
        <span>{running ? 'Generating…' : 'Generate'}</span><b>{live ? (price ? formatted(price.providerCents) : '…') : 'Free demo'}</b>
      </button>
      {error && <p className="notice" role="alert">{error} <button type="button" onClick={() => { setError(''); setQuote(undefined); setReload(n => n + 1) }}>Refresh quote</button></p>}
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
      if (r) setReferences(r.quote.references ?? [])
      setPrompt(detail.prompt); setDetail(undefined); requestAnimationFrame(() => input.current?.focus())
    }} />}
  </>
}
