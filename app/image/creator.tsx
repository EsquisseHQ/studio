'use client'
import { useCopy } from '../i18n'
import { useDisplay } from '../display-currency'
import { GenerationPreview, useRoutePrice, useStudioProvider } from '../studio-provider'

import { useEffect, useRef, useState } from 'react'
import { authClient } from '../../lib/auth-client'
import { displayReceipt, fileFormats, money, type AttemptStatus, type FileFormat, type Format, type Outcome, type Quote, type Receipt, type ReferenceInfo } from '../../lib/types'
import { isNanoRoute, type NanoRoute } from '../../lib/nano-routes'
import { isFalModel } from '../../lib/fal-models'
import { studioImageModels, studioModelId } from '../../lib/studio-image-models'
import { formatSize, type ImageModelId } from '../../lib/image-formats'
import { FormatPicker, SettingPicker } from './format-picker'
import { compatibleSettings, defaults, effortLevels, imageCapabilities, type ImageSettings } from '../../lib/image-settings'
import { Navigation } from '../navigation'
import { examples, GalleryCard, ImageDetails, renderItem, type GalleryItem } from '../gallery'
import './creation.css'
import { ReferencePicker } from './reference-picker'
import { ModelPicker } from './model-picker'
import { filterChips, filterGallery, GalleryFilterMenu, type GalleryFilters } from './gallery-filters'
import { matchesPeriod } from './gallery-date-filter'
import { defaultView, GalleryViewMenu, groupGallery, readGalleryView, type GalleryView } from './gallery-view'
import { loadLibrary, type LibraryImage } from './reference-library'
import { historyPrefix, readGuestRenders } from './render-history'

type StudioQuote = Quote & { missingKey?: boolean; unavailable?: string; publicDemo?: boolean }
type Saved = { quoteId: string; prompt: string; format: Format; fileFormat?: FileFormat; model?: ImageModelId; references?: ReferenceInfo[]; settings?: ImageSettings }
const qualityDetail = { Auto:'Choose detail for this resolution', Low:'Soft detail', Medium:'Balanced detail',
  High:'Natural detail', 'Very high':'Sharper edges', Max:'Strongest detail and finest encoding' }
async function post<T>(action: string, data: unknown): Promise<T> {
  const url = action === 'generate' ? '/v1/images/generations' : '/api/studio/' + action
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Esquisse-Client':'studio' }, body: JSON.stringify(data) })
  const body = await res.json()
  if (!res.ok) {
    if (/api.key|server key|BFL key/i.test(body.error ?? '')) throw new Error('This model connection is unavailable.')
    throw new Error(body.error || 'Connection interrupted.')
  }
  return body
}
function attemptMessage(attempt: AttemptStatus) {
  if (attempt.state === 'pending') return 'Generating your image…'
  if (attempt.state === 'review') return 'Delivery is unconfirmed. Check this attempt before generating again.'
  const status = attempt.message.match(/HTTP (\d{3})/)?.[1]
  if (status === '402' || /insufficient.*balance/i.test(attempt.message)) return 'Generation is unavailable because the model connection has insufficient credit.'
  if (/moderated/i.test(attempt.message)) return 'The image request was moderated.'
  return status ? 'The image request was rejected (HTTP ' + status + ').' : 'The model could not deliver an image.'
}
const inspiration = ['portrait', 'concrete', 'iris', 'coupe'].map(id => examples.find(item => item.id === id)!)
function recentFirst(a: Receipt, b: Receipt) { return b.createdAt.localeCompare(a.createdAt) }

type StudioProps = {fluxAvailable: boolean; nanoRoute: NanoRoute}
export default function Studio(props: StudioProps) {
  const ui=useCopy()
  const {data, isPending, error} = authClient.useSession()
  const userId = data?.user.id ?? null
  // Keep the bar mounted while the session resolves, including any open menus.
  return <>
    <Navigation />
    {isPending ? <main aria-busy="true" aria-label={ui("Image Studio")} /> :
      error && error.status !== 503 ? <main><p role="alert">{ui("Could not load your session. Refresh to try again.")}</p></main> :
      <Workspace key={userId ?? 'guest'} userId={userId} {...props} />}
  </>
}

function Workspace({userId, fluxAvailable, nanoRoute}: StudioProps & {userId:string | null}) {
  const ui=useCopy()
  const storageKey = userId ? 'esquisse.account.attempt.' + userId : 'esquisse.attempt.v1'
  const [prompt, setPrompt] = useState('')
  const [images, setImages] = useState<LibraryImage[]>([])
  const [references, setReferences] = useState<ReferenceInfo[]>([])
  const [preparing, setPreparing] = useState(false)
  async function refreshLibrary() { setImages(await loadLibrary(userId)) }
  useEffect(() => {
    let active=true
    const hash=new URLSearchParams(location.hash.slice(1))
    const fromCanvas=hash.has('board')
    const recreate=hash.get('recreate')
    if(fromCanvas||recreate)setPreparing(true)
    async function prepare(){
      const library=await loadLibrary(userId)
      if(!active)return
      setImages(library)
      if(!fromCanvas&&!recreate)return
      if((userId?sessionStorage:localStorage).getItem(storageKey)){
        if(recreate)setError('Finish your pending image request before recreating a shot.')
        return
      }
      const {importImage,saveImages}=await import('./reference-library')
      const draft=recreate?await (await import('../community/recreate')).shotDraft(recreate,userId,false):null
      if(!active)return
      if(draft){
        const receipt=draft.shot.asset?.receipt
        setPrompt(draft.prompt)
        chooseModel(receipt?.quote.modelId??(receipt&&!receipt.simulated?'flux':'demo'))
        if(receipt){
          const q=receipt.quote
          setFormat(q.format);setFileFormat(q.fileFormat??'png');setSettings(q.settings??defaults)
          setReferences(q.references??[])
          if(q.references?.some(ref=>!library.some(i=>i.id===ref.id&&i.digest===ref.digest)))
            setError('Some original references are unavailable. Remove or replace them before generating.')
          return
        }
      }
      const files=draft?[draft.file]:await (await import('../canvas/draft')).canvasFiles(userId,'image')
      const refs=await Promise.all(files.map(file=>importImage(file,file.name)))
      if(!active||!refs.length)return
      const unique=refs.filter((ref,i)=>refs.findIndex(r=>r.digest===ref.digest)===i)
      const selected=unique.map(ref=>library.find(i=>i.digest===ref.digest&&i.kind==='Image')??ref)
      await saveImages(selected,userId)
      if(!active)return
      setImages([...selected.filter(i=>!library.includes(i)),...library])
      setReferences(selected.map(({id,name,kind,digest})=>({id,name,kind,digest})))
    }
    void prepare().catch(()=>{if(active)setError(recreate?'Could not load this shot. Check your profile and try again.':'The image reference library is unavailable.')})
      .finally(()=>{if(active&&(fromCanvas||recreate))setPreparing(false)})
    return ()=>{active=false}
  }, [])
  const attachments = references.map(ref => images.find(i => i.id === ref.id && i.digest === ref.digest))
  const [preferredFormat, setFormat] = useState<Format>('1:1')
  const [preferredFile, setFileFormat] = useState<FileFormat>('png')
  const [model, setModel] = useState<ImageModelId>(fluxAvailable ? 'flux' : 'demo')
  const live = model !== 'demo'
  const publicId = studioModelId(model)
  const caps = imageCapabilities[publicId]
  const [selectedNanoRoute, setSelectedNanoRoute] = useState(nanoRoute)
  const [preferredSettings, setSettings] = useState<ImageSettings>(defaults)
  const seedream = model === 'seedream-5.5'
  const fileOptions = seedream ? (['png','jpeg'] as const) : fileFormats
  const fileFormat = seedream && (preferredSettings.background === 'Transparent' || preferredFile === 'webp') ? 'png' : preferredFile
  const settings = compatibleSettings(model, fileFormat, preferredSettings)
  const {quality, resolution, background, count, effort} = settings
  function changeSetting<K extends keyof ImageSettings>(key: K, value: ImageSettings[K]) {
    setSettings({...settings, [key]:value})
  }
  const format = formatSize(model, preferredFormat) ? preferredFormat : '1:1'
  const [quote, setQuote] = useState<StudioQuote>()
  const quotedRefs = quote?.references ?? []
  const sameRefs = quotedRefs.length === references.length && references.every((ref,i) => ref.id === quotedRefs[i].id && ref.digest === quotedRefs[i].digest)
  const sameSettings = quote?.settings?.quality === quality && quote.settings.resolution === resolution &&
    quote.settings.background === background && quote.settings.count === count && quote.settings.effort === effort
  const price = quote?.format === format && quote.fileFormat === fileFormat && quote.modelId === model && sameRefs && sameSettings ? quote : undefined
  const modelName=live?studioImageModels.find(entry=>entry.id===publicId)?.name:undefined
  const expires=price?Date.parse(price.expiresAt):0
  const provider=useStudioProvider('image',count,{prompt,size:resolution,ratio:format,model:modelName,
    // Preserve the exact Studio quote for a pinned variant, including its aspect ratio.
    studioQuote:modelName && price && price.totalCents!==null && price.currency==='USD' && !price.estimated ? {
      provider:'Esquisse',supplier:price.supplier,model:modelName,id:price.id,kind:'image',balance:null,
      checked:Date.now(),expires,price:price.totalCents/(100*count),quality:parseFloat(resolution)*1024,
      unit:'1 image · '+resolution+' · '+format
    }:undefined
  })
  const [history, setHistory] = useState<Receipt[]>([])
  const [filters, setFilters] = useState<GalleryFilters>({})
  const [downloads, setDownloads] = useState<Set<string>>(new Set())
  const downloadPrefix = 'esquisse.download.' + (userId ?? 'guest') + '.'
  useEffect(() => {
    function sync() {
      try { setDownloads(new Set(Object.keys(localStorage).filter(key => key.startsWith(downloadPrefix)).map(key => key.slice(downloadPrefix.length)))) }
      catch { /* Downloads can still be tracked for this session. */ }
    }
    function onStorage(e: StorageEvent) { if (!e.key || e.key.startsWith(downloadPrefix)) sync() }
    sync()
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [downloadPrefix])
  function recordDownload(id: string) {
    setDownloads(current => new Set(current).add(id))
    try { localStorage.setItem(downloadPrefix + id, '1') } catch { /* Keep the in-memory mark. */ }
  }
  const viewKey = 'esquisse.gallery-view.' + (userId ?? 'guest')
  const [view,setView] = useState(defaultView)
  useEffect(() => { setView(readGalleryView(viewKey)) }, [viewKey])
  function changeView(next:GalleryView) {
    setView(next)
    try { localStorage.setItem(viewKey,JSON.stringify(next)) } catch { /* Keep this session's settings. */ }
  }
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
    if (userId) {
      try {
        if (localStorage.getItem('esquisse.account.'+userId+'.auto-publish')==='true') {
          const key='esquisse.portfolio.'+userId
          const portfolio=JSON.parse(localStorage.getItem(key) ?? '{}')
          portfolio.shots=Array.from(new Set([...(portfolio.shots ?? []), ...ids]))
          localStorage.setItem(key,JSON.stringify(portfolio))
        }
      } catch { setError('Your render was saved, but could not be added to your profile.') }
      return
    }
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
      }).catch(() => { if (!controller.signal.aborted) setError(ui("Your saved images could not be loaded. Refresh to try again.")) })
      return () => controller.abort()
    }
    function sync() {
      setHistory(readGuestRenders().sort(recentFirst))
    }
    function onStorage(e: StorageEvent) { if (!e.key || e.key.startsWith(historyPrefix)) sync() }
    try { sync() } catch { setError(ui("Local history is unavailable.")) }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])
  useEffect(() => {
    try {
      const raw = (userId ? sessionStorage : localStorage).getItem(storageKey)
      if (raw) {
        const saved: Saved = JSON.parse(raw)
        if (saved.model)provider.models.pick()
        if (isNanoRoute(saved.model)) setSelectedNanoRoute(saved.model)
        setModel(saved.model || 'demo'); setFormat(saved.format); setPrompt(saved.prompt); setTracked(saved.quoteId)
        setFileFormat(saved.fileFormat ?? 'png')
        setSettings(saved.settings ?? defaults)
        setReferences(saved.references ?? [])
      }
    } catch { setError(ui("Local storage is unavailable.")) }
    const params = new URLSearchParams(window.location.search)
    const battlePrompt = new URLSearchParams(window.location.hash.slice(1)).get('prompt')
    if (battlePrompt) setPrompt(battlePrompt)
    if (params.get('view') === 'mine') setFilters({source:'mine'})
    const requested = params.get('model')
    if(requested==='demo' || requested==='flux' || requested==='nano-banana-pro' || isNanoRoute(requested) || isFalModel(requested))provider.models.pick()
    if (requested === 'nano-banana-pro') {
      setModel(nanoRoute); setSelectedNanoRoute(nanoRoute)
    } else if (requested === 'demo' || requested === 'flux' || isNanoRoute(requested) || isFalModel(requested)) {
      if (isNanoRoute(requested)) setSelectedNanoRoute(requested)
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
          setProgress(attemptMessage(result))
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
    post<StudioQuote>('quote', { userId, format, model, fileFormat, references, settings }).then(q => { if (active) setQuote(q) })
      .catch(() => { if (active) setError(ui("The price is unavailable. Try again to refresh it.")) })
    return () => { active = false }
  }, [format, model, fileFormat, references, reload, ready, quality, resolution, background, count, effort])

  async function run() {
    if(provider.preview)return
    if (lock.current || tracked || preparing || attachments.includes(undefined) || !price || price.missingKey || !prompt.trim()) return
    lock.current = true
    setBusy(true)
    setFilters({})
    window.scrollTo({ top: 0 })
    setError('')
    setProgress(''); setRetryId('')
    const saved: Saved = { quoteId: price.id, prompt: prompt.trim(), format, fileFormat, model, references, settings:price.settings }
    try {
      const storage = userId ? sessionStorage : localStorage
      storage.setItem(storageKey, JSON.stringify(saved))
      const result = await post<Outcome>('generate', {...saved, images:attachments.map(item => item!.data.split(',')[1])})
      if ('state' in result) {
        setProgress(attemptMessage(result))
        if (result.state === 'pending') setTracked(result.id)
      } else { remember(result) }
      setQuote(undefined)
      setReload(value => value + 1)
    } catch (err) { setError(err instanceof Error ? err.message : 'Generation interrupted.'); setRetryId(saved.quoteId) }
    finally { lock.current = false; setBusy(false) }
  }
  const running = busy || Boolean(tracked)
  const fx=useDisplay()
  const routePrice=useRoutePrice()
  const formatted = (cents: number | null) => cents === null ? 'Usage-based' : fx.text(fx.price(cents,price?.currency),money(cents,price?.currency))
  function chooseModel(next: ImageModelId) {
    if(next==='demo')provider.reset()
    else provider.models.pick()
    if (isNanoRoute(next)) setSelectedNanoRoute(next)
    setSettings(compatibleSettings(next, fileFormat, settings))
    setFormat(formatSize(next, format) ? format : '1:1')
    setModel(next); setError(''); setProgress('')
  }
  const chips = filterChips(filters).filter(chip => chip.label)
  const cards = filterGallery(filters.source === 'examples' ? examples : history.map(renderItem),
    filters, new Set(images.filter(image => image.favorite).map(image => image.id)), downloads)
  const filteredEmpty = chips.length > 0 && (history.length > 0 || filters.source === 'examples')
  const showQueue = running && (!filters.source || filters.source === 'mine') &&
    (!filters.models?.length || filters.models.includes(publicId)) && matchesPeriod(filters.period,new Date().toISOString(),new Date()) && !filters.favorites && !filters.downloaded
  return <>
    <main className="image-workspace" aria-label={ui("Image Studio")}>
      <div className="creation-body">
      <div className="creation-toolbar" ref={toolbar} onBlur={e => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setPanel(null)
      }}>
        <div className="gallery-filter-chips">{chips.map(({key,label}) =>
          <button key={key} className="active-filter" aria-label={'Remove filter: ' + label} onClick={() => setFilters({...filters,[key]:undefined})}>
            {label}<span aria-hidden="true">×</span>
          </button>)}</div>
        <div className="gallery-controls">
          <button aria-expanded={panel === 'filter'} aria-controls="creation-filters" onClick={() => setPanel(panel === 'filter' ? null : 'filter')}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h8m4 0h6M3 17h4m4 0h10"/><circle cx="13" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>{ui("Filter")}</button>
          <button aria-expanded={panel === 'view'} aria-controls="creation-view" onClick={() => setPanel(panel === 'view' ? null : 'view')}>
            <i className="grid-icon" aria-hidden="true" /> {ui("View")}</button>
          {panel === 'filter' && <GalleryFilterMenu filters={filters} change={(next,keepOpen) => {
            setFilters(next)
            if (keepOpen) return
            setPanel(null)
            toolbar.current?.querySelector<HTMLButtonElement>('[aria-controls="creation-filters"]')?.focus()
          }} />}
          {panel === 'view' && <GalleryViewMenu view={view} change={changeView} />}
        </div>
      </div>
      <section className="result-gallery" aria-label={ui("Image gallery")} data-size={view.size}>
        {Array.from(groupGallery(cards,view.split,showQueue), ([key,group]) => <div key={key}>
          {group.title && <h2>{group.title}</h2>}
          <div className={'gallery gallery-' + view.layout}>
            {group.queue && <div className="queue-tile" role="status"><i /><strong>{ui("Generating image")}</strong><span>{studioImageModels.find(entry => entry.id === publicId)?.name}</span></div>}
            {group.items.map(item => <GalleryCard key={item.id} item={item} open={() => setDetail(item)} onDownload={recordDownload} />)}
          </div>
        </div>)}
      </section>
      {!cards.length && !showQueue && filteredEmpty && <div className="creation-empty gallery-no-matches">
        <p role="status">{ui("No images match these filters.")}</p>
        <button onClick={() => setFilters({})}>{ui("Clear filters")}</button>
      </div>}
      {!cards.length && !showQueue && !filteredEmpty && <div className="creation-empty">
        <div className="study-fan" aria-label={ui("Example prompts")}>{inspiration.map(item =>
          <button key={item.id} title={item.title} aria-label={'Explore ' + item.title} onClick={() => setDetail(item)}>
            <img src={item.image} alt="" />
          </button>)}</div>
        <h1>{ui("Know the price")}<br />{ui("before you create.")}</h1>
      </div>}
      </div>
    </main>
    <form className="dock creation-dock" aria-label={ui("Create an image")} onSubmit={e => { e.preventDefault(); void run() }}>
      <div className="prompt-row">{Boolean(references.length) && <div className="attached-refs" aria-label={ui("Attached references")}>{references.map((ref,i) =>
        <button type="button" key={ref.id} disabled={running || preparing} title={'Remove ' + ref.name} aria-label={'Remove ' + ref.name}
          onClick={() => setReferences(current => current.filter(r => r.id !== ref.id))}>
          {attachments[i] && <img src={attachments[i].data} alt="" />}<span>{ref.kind === 'Image' ? '' : '@'}{ref.name}</span> ×</button>)}</div>}
        <textarea ref={input} id="prompt" aria-label={ui("Description")}
        value={prompt} maxLength={2000} disabled={running || !ready} onChange={e => setPrompt(e.target.value)}
        placeholder={live ? ui("Describe the image you want to create…") : references.length ? ui("Describe the lighting or framing for your reference…") : ui("Describe the lighting or framing for the demo perfume photo…")}/></div>
      <div className="dock-tools"><ReferencePicker userId={userId} images={images} selected={references} history={history} disabled={running || !ready}
        select={setReferences} refresh={refreshLibrary} preparing={setPreparing} />
        <ModelPicker routing={provider.models} value={publicId} onChange={id => chooseModel(id === 'nano-banana-pro' ? selectedNanoRoute : id)} disabled={running || !ready} />
        {caps.resolution.length > 1 && <SettingPicker label="Resolution" options={caps.resolution} value={resolution}
          onChange={v => changeSetting('resolution', v)} disabled={running || !ready}
          detail={live ? undefined : v => v === '1K' ? 'Default size for this aspect ratio' : v === '2K' ? '2048 px on the long edge' : '3840 px on the long edge'} />}
        <FormatPicker value={format} resolution={resolution} onChange={setFormat} model={model} disabled={running || !ready} />
        {caps.background.length > 1 && <SettingPicker label="Background" options={caps.background.filter(v => seedream || v !== 'Transparent' || fileFormat !== 'jpeg')}
          value={background} onChange={v => changeSetting('background', v)} disabled={running || !ready}
          detail={seedream ? v => v === 'Transparent' ? 'Exports as PNG' : undefined : live ? undefined : v => v === 'Auto' ? 'Keep the source background' : v === 'Opaque' ? 'Flatten transparency to white' : 'Cutout sample or clear reference canvas'} />}
        {(!seedream || background !== 'Transparent') && <SettingPicker label="File format" options={fileOptions} value={fileFormat} onChange={next => {
          setFileFormat(next); setSettings(compatibleSettings(model, next, settings))
        }} display={f => f.toUpperCase()} disabled={running || !ready} />}
        {caps.quality.length > 1 && <SettingPicker label="Quality" options={caps.quality} value={quality}
          onChange={v => changeSetting('quality', v)} disabled={running || !ready} detail={live ? undefined : v => qualityDetail[v]} />}
        {effort && <SettingPicker label="Reasoning effort" options={effortLevels} value={effort} onChange={v => changeSetting('effort',v)} disabled={running || !ready} />}
        {caps.maxCount > 1 && <div className="image-count" role="group" aria-label={ui("Number of images")}>
          <button type="button" disabled={running || !ready || count === 1} aria-label={ui("Fewer images")} onClick={() => changeSetting('count', count - 1)}>−</button>
          <span className="image-count-value" aria-live="polite" aria-atomic="true" title={`${count} of ${caps.maxCount} images`}>
            {count}<span>/{caps.maxCount}</span>
          </span>
          <button type="button" disabled={running || !ready || count === caps.maxCount} aria-label={ui("More images")} onClick={() => changeSetting('count', count + 1)}>+</button>
        </div>}
        {provider.picker({busy:running||preparing,price:!live?'Free demo':price?(price.estimated?'From ':'')+formatted(price.totalCents):undefined})}
      </div>
      {provider.multiple && provider.route ? <GenerationPreview route={provider.route} priority={provider.priority} count={count}
        busy={running||preparing} blocked={!ready||!prompt.trim()||attachments.includes(undefined)} edit={provider.editProviders}/> : <button className="generate"
        title={provider.route && 'Preview only · '+provider.route.detail}
        disabled={provider.preview || !price || price.missingKey || preparing || attachments.includes(undefined) || running || !prompt.trim()}>
        <span>{running ? ui("Generating…") : count > 1 ? ui('Generate')+' '+count : ui("Generate")}</span>
        <b title={provider.route?.estimate??(price?.totalCents!=null?money(price.totalCents,price.currency):undefined)}>{provider.route ? (provider.route.estimate ? '≈ '+routePrice(provider.route) : ui("Preview only"))
          : live ? (price ? (price.estimated ? 'From ' : '') + formatted(price.totalCents) : '…') : ui("Free demo")}</b>
      </button>}
      {error && <p className="notice" role="alert">{error} <button type="button" onClick={() => { setError(''); setQuote(undefined); setReload(n => n + 1) }}>{ui("Refresh price")}</button></p>}
      {progress && <p className="notice" role="status">{progress}</p>}
      {references.length > 1 && (model === 'demo' || model === 'flux') && <p className="notice">{ui("Your references are combined into one image in the order shown.")}</p>}
      {attachments.includes(undefined) && <p className="notice">{ui("A saved reference is unavailable in this browser. Remove it to generate.")}</p>}
      {retryId && !running && <button type="button" className="notice" onClick={() => { setError(''); setTracked(retryId); setRetryId('') }}>{ui("Check last attempt")}</button>}
      {!provider.preview && price?.publicDemo && <p className="notice">{live ? ui("Choose Esquisse Demo to generate a free image.") : ui("Download your image and receipt to keep them. Demo files are temporary.")}</p>}
      {!provider.preview && price?.missingKey && !price.publicDemo && price.unavailable?.startsWith('Sign in') && <p className="notice">{price.unavailable}</p>}
    </form>
    {detail && <ImageDetails item={detail} close={() => setDetail(undefined)} running={running} onDownload={recordDownload} reuse={() => {
      const r = detail.receipt
      if (r) { chooseModel(r.quote.modelId ?? (r.simulated ? 'demo' : 'flux')); setFormat(r.quote.format); setFileFormat(r.quote.fileFormat ?? 'png') }
      if (r) { setReferences(r.quote.references ?? []); setSettings(r.quote.settings ?? defaults) }
      setPrompt(detail.prompt); setDetail(undefined); requestAnimationFrame(() => input.current?.focus())
    }} />}
  </>
}
