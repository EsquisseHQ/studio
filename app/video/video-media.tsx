'use client'

import { useEffect, useState } from 'react'

const paths = {
  filter: 'M3 6h18M6 12h12m-9 6h6',
  grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  list: 'M3 4h18v16H3z M3 10h18',
  masonry: 'M3 3h18v18H3z M12 3v18 M3 13h9m0-5h9',
  calendar: 'M3 6h18v15H3z M3 10h18 M7 3v5m10-5v5',
  hidden: 'm3 3 18 18 M9 5c6-2 10 2 13 7l-3 4 M6 7l-4 5c4 6 9 9 15 6',
  film: 'M3 4h18v16H3z M7 4v16 M17 4v16 M3 9h4m10 0h4M3 15h4m10 0h4',
  photo: 'M6 4.5h12a2.5 2.5 0 0 1 2.5 2.5v10a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 17V7A2.5 2.5 0 0 1 6 4.5Z M4 16l4.8-4.8a1 1 0 0 1 1.4 0l3.4 3.4 2-2a1 1 0 0 1 1.4 0l3.4 3.4 M16.5 8.7a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z',
  camera: 'M5.5 6.5h8A2.5 2.5 0 0 1 16 9v6a2.5 2.5 0 0 1-2.5 2.5h-8A2.5 2.5 0 0 1 3 15V9a2.5 2.5 0 0 1 2.5-2.5Z M16 10l5-3v10l-5-3',
  audio: 'M3 11v2m3.6-5v8m3.6-12v16m3.6-13v10m3.6-8v6m3.6-4v2',
  references: 'M4 13V6a3 3 0 0 1 3-3h9 M9 7h9a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3v-8a3 3 0 0 1 3-3Z M9.5 16l3-3 2.2 2.2 1.8-1.8 1.5 1.5',
  frames: 'M2.5 8V5.5h4M17.5 5.5h4V8m0 8v2.5h-4m-11 0h-4V16 M6 9h5v6H6z M14 9h4v6h-4z',
  prompt: 'm4 17-.7 3.7L7 20l11.6-11.6-3-3L4 17Z M14 7l3 3 M17.2 3.8l1-1a1.5 1.5 0 0 1 2.1 0l.9.9a1.5 1.5 0 0 1 0 2.1l-1 1 M12 20.5h8',
  folder: 'M3 6h6l2 2h10v12H3z',
  book: 'M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14',
  detail: 'M3 4h18v16H3z M15 4v16',
  heart: 'M20 5a5 5 0 0 0-8 1 5 5 0 0 0-8-1c-3 3-1 6 1 8l7 7 7-7c2-2 4-5 1-8z',
  download: 'M12 3v12m-5-5 5 5 5-5 M4 17v4h16v-4',
  close: 'm6 6 12 12M18 6 6 18',
  plus: 'M12 4v16M4 12h16',
  arrow: 'm9 6 6 6-6 6',
} as const

export function VideoIcon({name}: {name:keyof typeof paths}) {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>
}

export function FilePreview({file, large = false}: {file:File; large?:boolean}) {
  const [url,setUrl] = useState('')
  useEffect(() => {
    const objectUrl = URL.createObjectURL(file)
    setUrl(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [file])
  if (!url) return null
  if (file.type.startsWith('image/')) return <img src={url} alt={file.name}/>
  if (file.type.startsWith('video/')) return <video src={url} controls={large} playsInline muted={!large} preload="metadata" aria-label={file.name}/>
  return large ? <audio controls src={url} aria-label={file.name}/> : <VideoIcon name="audio"/>
}

export function UploadTile({label, accept, multiple = false, add, small = false}: {
  label:string; accept:string; multiple?:boolean; add:(files:File[])=>void; small?:boolean
}) {
  return <label className={'vc-upload' + (small ? ' small' : '')}>
    <input type="file" aria-label={label} accept={accept} multiple={multiple} onChange={event => {
      add(Array.from(event.target.files ?? []))
      event.target.value = ''
    }}/>
    {multiple && !small ? <span className="vc-upload-icons" aria-hidden="true"><i><VideoIcon name="photo"/></i><i><VideoIcon name="camera"/></i><i><VideoIcon name="audio"/></i></span> : <VideoIcon name={small ? 'plus' : accept === 'video/*' ? 'camera' : 'photo'}/>}
    {!small && <strong>{label}</strong>}
    {multiple && !small && <small>Images, video & audio</small>}
  </label>
}
