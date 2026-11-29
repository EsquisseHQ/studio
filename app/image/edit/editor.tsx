'use client'

import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { imageTools, type ImageTool } from '../../../lib/image-tools'

type Mode = ImageTool | 'edit'
type Point = {x: number; y: number}
async function readImage(url: string) {
  const img = new Image()
  img.src = url
  await img.decode()
  return img
}
async function openFile(file: File) {
  const url = URL.createObjectURL(file)
  try { return await readImage(url) } finally { URL.revokeObjectURL(url) }
}

export function Editor({initialTool}: {initialTool: Mode}) {
  const [tool, setTool] = useState<Mode>(initialTool)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [base, setBase] = useState<HTMLImageElement>()
  const [extra, setExtra] = useState<HTMLImageElement[]>([])
  const [level, setLevel] = useState(100)
  const [scale, setScale] = useState(2)
  const [position, setPosition] = useState<Point>({x: .5, y: .5})
  const [color, setColor] = useState('#9c63ef')
  const [brush, setBrush] = useState(24)
  const [source, setSource] = useState<Point>()
  const [revision, setRevision] = useState(0)
  const [error, setError] = useState('')
  const upload = useRef(0)
  const stroke = useRef<{last: Point; start: Point; pointer: number} | null>(null)
  useEffect(() => {
    let mounted = true
    readImage('/studies/portrait.webp').then(img => {
      if (mounted && upload.current === 0) setBase(img)
    }).catch(() => { if (mounted) setError('Choose an image to start.') })
    return () => { mounted = false }
  }, [])
  async function load(files: File[], secondary = false) {
    if (!files.length) return
    const ticket = secondary ? undefined : ++upload.current
    try {
      const images = await Promise.all(files.map(openFile))
      if (ticket !== undefined && ticket !== upload.current) return
      if (secondary) setExtra(images)
      else { setBase(images[0]); setSource(undefined) }
      setError('')
    } catch { setError('This image could not be opened. Try a PNG, JPEG or WebP file.') }
  }
  useEffect(() => {
    const el = canvas.current
    const ctx = el?.getContext('2d')
    if (!base || !el || !ctx) return
    const ratio = Math.min(tool === 'upscale' ? scale : 1, 4096 / Math.max(base.width, base.height))
    el.width = Math.max(1, Math.round(base.width * ratio))
    el.height = Math.max(1, Math.round(base.height * ratio))
    const w = el.width, h = el.height
    ctx.imageSmoothingQuality = 'high'
    if (tool === 'edit') ctx.filter = 'brightness(' + level + '%)'
    ctx.drawImage(base, 0, 0, w, h)
    ctx.filter = 'none'
    if (tool === 'relight') {
      const x = position.x * w, y = position.y * h
      const light = ctx.createRadialGradient(x,y,0,x,y,Math.max(w,h) * .8)
      light.addColorStop(0, 'rgba(255,231,207,' + level / 200 + ')')
      light.addColorStop(1, 'transparent')
      ctx.fillStyle = light; ctx.fillRect(0, 0, w, h)
    }
    if (tool === 'mangaka') {
      const original = ctx.getImageData(0, 0, w, h).data
      const pitch = Math.max(3, Math.round(level / 10))
      ctx.fillStyle = 'white'; ctx.fillRect(0,0,w,h)
      ctx.fillStyle = '#141218'
      for (let y = 0; y < h; y += pitch) {
        for (let x = 0; x < w; x += pitch) {
          const i = (y*w+x)*4
          const ink = 1 - (.299*original[i]+.587*original[i+1]+.114*original[i+2])/255
          ctx.beginPath(); ctx.arc(x,y,Math.sqrt(ink)*pitch*.69,0,2*Math.PI); ctx.fill()
        }
      }
    }
    if (tool === 'moodboard' && extra.length) {
      const images = [base, ...extra]
      const cols = Math.ceil(Math.sqrt(images.length)), rows = Math.ceil(images.length / cols)
      const cw = w/cols, ch = h/rows
      ctx.fillStyle = '#161418'; ctx.fillRect(0,0,w,h)
      images.forEach((img, i) => {
        const fit = Math.min(cw/img.width,ch/img.height)*.95
        const iw = img.width*fit, ih = img.height*fit
        ctx.drawImage(img,(i%cols)*cw+(cw-iw)/2,Math.floor(i/cols)*ch+(ch-ih)/2,iw,ih)
      })
    }
    if (tool === 'face-swap' && extra[0]) {
      const img = extra[0], fw = w * level / 300, fh = fw * img.height / img.width
      const x = position.x*w, y = position.y*h
      ctx.save(); ctx.beginPath(); ctx.ellipse(x,y,fw/2,fh/2,0,0,2*Math.PI); ctx.clip()
      ctx.drawImage(img,x-fw/2,y-fh/2,fw,fh); ctx.restore()
    }
  }, [base, extra, level, scale, position, revision, tool])

  function paint(event: PointerEvent<HTMLCanvasElement>, initial: boolean) {
    const el = event.currentTarget, rect = el.getBoundingClientRect(), ctx = el.getContext('2d')
    if (!base || !ctx || (!initial && stroke.current?.pointer !== event.pointerId)) return
    const pt = {x: (event.clientX-rect.left)*el.width/rect.width, y: (event.clientY-rect.top)*el.height/rect.height}
    if (initial) {
      if (tool === 'inpaint' && !source) { setSource(pt); return }
      el.setPointerCapture(event.pointerId)
      stroke.current = {last: pt, start: pt, pointer: event.pointerId}
    }
    if (tool === 'face-swap' || tool === 'relight') {
      setPosition({x: pt.x/el.width, y: pt.y/el.height})
    }
    if (tool === 'canvas' && stroke.current) {
      ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = brush; ctx.lineCap = 'round'
      ctx.beginPath(); ctx.moveTo(stroke.current.last.x,stroke.current.last.y); ctx.lineTo(pt.x,pt.y); ctx.stroke()
      ctx.beginPath(); ctx.arc(pt.x,pt.y,brush/2,0,2*Math.PI); ctx.fill()
    }
    if (tool === 'inpaint' && source && stroke.current) {
      ctx.save(); ctx.beginPath(); ctx.arc(pt.x,pt.y,brush/2,0,2*Math.PI); ctx.clip()
      ctx.drawImage(base,stroke.current.start.x-source.x,stroke.current.start.y-source.y,el.width,el.height)
      ctx.restore()
    }
    if (stroke.current) stroke.current.last = pt
  }
  function download() {
    canvas.current?.toBlob(blob => {
      if (!blob) { setError('Export failed. Please try again.'); return }
      const url = URL.createObjectURL(blob), link = document.createElement('a')
      link.href = url; link.download = 'esquisse-' + tool + '.png'; link.click()
      setTimeout(() => URL.revokeObjectURL(url), 60000)
    }, 'image/png')
  }
  const info = imageTools.find(item => item.id === tool)
  return <><div className="page-head"><h1>{info?.name || 'Edit Image'}</h1></div><div className="edit-layout">
    <div className="edit-stage"><canvas ref={canvas} aria-label="Image preview" onPointerDown={e => paint(e,true)}
      onPointerMove={e => paint(e,false)} onLostPointerCapture={() => { stroke.current = null }} /></div>
    <aside className="edit-controls">
      <label>Source image<input type="file" accept="image/*" onChange={e => void load(Array.from(e.target.files || []))} /></label>
      <label>Tool<select value={tool} onChange={e => { const next = e.target.value as Mode; setTool(next); setSource(undefined); setExtra([]); setLevel(100); window.history.replaceState(null, '', next === 'edit' ? '/image/edit' : '/image/edit?tool=' + next) }}>
        <option value="edit">Edit Image</option>{imageTools.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
      <p>{info?.hint || 'Adjust the brightness and export your image.'}</p>
      {tool === 'upscale' && <label>Scale<select value={scale} onChange={e => setScale(Number(e.target.value))}><option value="2">2×</option><option value="4">4×</option></select></label>}
      {(tool === 'moodboard' || tool === 'face-swap') && <label>{tool === 'face-swap' ? 'Cropped face' : 'Reference images'}<input type="file" accept="image/*" multiple={tool === 'moodboard'} onChange={e => void load(Array.from(e.target.files || []),true)} /></label>}
      {['edit','relight','face-swap','mangaka'].includes(tool) && <label>{{edit:'Brightness',relight:'Light intensity','face-swap':'Face size',mangaka:'Dot spacing'}[tool as 'edit'|'relight'|'face-swap'|'mangaka']}<input type="range" min="5" max="180" value={level} onChange={e => setLevel(Number(e.target.value))} /></label>}
      {(tool === 'canvas' || tool === 'inpaint') && <label>Brush size<input type="range" min="2" max="120" value={brush} onChange={e => setBrush(Number(e.target.value))} /></label>}
      {tool === 'canvas' && <label>Brush color<input type="color" value={color} onChange={e => setColor(e.target.value)} /></label>}
      {tool === 'inpaint' && <button onClick={() => setSource(undefined)}>{source ? 'Choose another source point' : 'Tap the image to set the source'}</button>}
      {(tool === 'inpaint' || tool === 'canvas') && <button onClick={() => setRevision(n => n+1)}>Clear strokes</button>}
      <button className="export-edit" disabled={!base} onClick={download}>Download PNG</button>
      {error && <p role="alert">{error}</p>}
    </aside>
  </div></>
}
