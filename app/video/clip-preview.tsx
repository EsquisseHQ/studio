'use client'
import { useCopy } from '../i18n'

import { useEffect, useState } from 'react'

export function ClipPreview({motion}: {motion: boolean}) {
  const ui=useCopy()
  const [file, setFile] = useState<File>()
  const [url, setUrl] = useState('')
  const [error, setError] = useState(false)
  useEffect(() => {
    if (!file) return
    const source = URL.createObjectURL(file)
    setUrl(source)
    return () => URL.revokeObjectURL(source)
  }, [file])
  return <section className="screen clip-preview">
    <video key={url} controls playsInline preload="metadata" aria-label={ui("Clip preview")}
      src={url || '/media/coupe.mp4'} onError={() => setError(true)} />
    <div className="clip-controls">
      <label>{motion ? ui("Motion reference") : ui("Source clip")}
        <input type="file" accept="video/*" onChange={e => { if (e.target.files?.[0]) { setFile(e.target.files[0]); setError(false) } }} />
      </label>
      <p>{motion ? ui("Review the movement in a reference clip. Motion transfer is planned.") : ui("Scrub through a source clip with the player controls.")}</p>
      {error && <p role="alert">{ui("This clip could not be played. Try an MP4 or WebM file.")}</p>}
    </div>
  </section>
}
