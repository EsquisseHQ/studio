'use client'
import { useCopy } from '../i18n'

import { useEffect, useState } from 'react'

const paths = {
  copy:'M9 8h11v13H9z M15 8V3H4v13h5',
  open:'M5 19 19 5M6 5h13v13',
  rerun:'M4 10a8 8 0 1 1 1 7M4 4v6h6',
  share:'M3 19q2-10 11-10V4l8 8-8 8v-5q-7-2-11 4Z',
  palette:'M4 17V3h6v14a3 3 0 1 1-6 0Zm6-7 6-6 4 4-10 10M6 20h15v-6h-7M7 16h.1',
  relight:'M3 18h18M6 18a6 6 0 0 1 12 0M12 4v4M3 8l3 3m15-3-3 3M5 21h14',
  mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0ZM5 11a7 7 0 0 0 14 0m-7 7v4m-3 0h6',
  box: 'm12 2 9 5v10l-9 5-9-5V7z M3 7l9 5 9-5 M12 12v10',
  trash: 'M3 6h18 M9 6V3h6v3 M6 6l1 15h10l1-15 M10 10v7m4-7v7',
  trend: 'm3 17 6-6 4 4 8-10m-6 0h6v6',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4v5l3 2',
  lock: 'M6 10h12v10H6z M8.5 10V7a3.5 3.5 0 0 1 7 0v3M12 14v2',
  people: 'M15 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m6-9a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm7-7a3.5 3.5 0 0 1 0 7m2 3a4 4 0 0 1 3 4v2',
  shield: 'M12 3 4 6v6c0 4 3.2 7.1 8 9 4.8-1.9 8-5 8-9V6l-8-3Zm0 5v5m0 3h.01',
  approval: 'M8 12V6.5a1.5 1.5 0 0 1 3 0V11m0-4.5V4a1.5 1.5 0 0 1 3 0v7m0-4.5a1.5 1.5 0 0 1 3 0V12m0-3a1.5 1.5 0 0 1 3 0v5c0 4.5-2.4 7-6.5 7-2.8 0-4.5-1.3-6.2-3.6L3.8 12a1.5 1.5 0 0 1 2.4-1.8L8 12.5',
  more: 'M4 12h1m6.5 0h1m6.5 0h1',
  memory: 'M9 4a3 3 0 0 0-5 3 4 4 0 0 0-1 7 4 4 0 0 0 5 5c1 3 4 2 4 0V6c0-3-2-4-3-2Zm6 0a3 3 0 0 1 5 3 4 4 0 0 1 1 7 4 4 0 0 1-5 5c-1 3-4 2-4 0M5 10c3 0 4 2 4 4m10-4c-3 0-4 2-4 4',
  upload: 'M12 16V3m-6 6 6-6 6 6M3 16v4a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-4',
  stillCamera: 'M4 6.5h3l1.5-2h7l1.5 2h3a1 1 0 0 1 1 1V19H3V7.5a1 1 0 0 1 1-1Zm12 6a4 4 0 1 0-8 0 4 4 0 0 0 8 0Z',
  sliders: 'M3 7h6m5 0h7M3 17h10m5 0h3M14 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
  link: 'm10 14 4-4m-6 2-2 2a3.5 3.5 0 0 0 5 5l3-3m-4-8 3-3a3.5 3.5 0 0 1 5 5l-2 2',
  folderPlus: 'M12 19H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5l2 3h8a1 1 0 0 1 1 1v3m-2 2v7m-3.5-3.5h7',
  check: 'm4 12 5 5L20 6',
  milestones: 'M6 4v17m0-16h12l-3 3 3 3H6m3 5h9m-3 3h3',
  puzzle: 'M4 5h5a2.5 2.5 0 1 1 5 0h5v5a2.5 2.5 0 1 1 0 5v5h-5a2.5 2.5 0 1 0-5 0H4v-5a2.5 2.5 0 1 0 0-5Z',
  workflow: 'M3 3h6v6H3z M15 15h6v6h-6z M6 9v6a3 3 0 0 0 3 3h6m-2-5 3 3 3-3M9 6h4a3 3 0 0 1 3 3v7',
  website: 'M4 4.5h16a1.5 1.5 0 0 1 1.5 1.5v11.5A1.5 1.5 0 0 1 20 19H4a1.5 1.5 0 0 1-1.5-1.5V6A1.5 1.5 0 0 1 4 4.5Zm-1.5 4h19M6 6.5h.1m2.5 0h.1m-.2 5-2 2 2 2m4-4 2 2-2 2',
  chatBubble: 'M6 4h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-7l-6 3v-3a3 3 0 0 1-2-3V7a3 3 0 0 1 3-3Zm1 5h10M7 13h6',
  videoPlay: 'M5 4.5h14A2.5 2.5 0 0 1 21.5 7v10a2.5 2.5 0 0 1-2.5 2.5H5A2.5 2.5 0 0 1 2.5 17V7A2.5 2.5 0 0 1 5 4.5Zm5 4v7l5.5-3.5L10 8.5Z',
  search: 'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5L21 21',
  agent: 'M7 7h10a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-7a3 3 0 0 1 3-3Zm5-4v4m-4 5v1m8-1v1m-6 3h4',
  paperclip: 'm8 13 7-7a3 3 0 0 1 4 4l-9 9a5 5 0 0 1-7-7L13 2m-6 12 8-8',
  web: 'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20ZM2 12h20M12 2c-5 5-5 15 0 20 5-5 5-15 0-20Z',
  code: 'm7 7-5 5 5 5m10-10 5 5-5 5m-4-15-4 20',
  text: 'M4 6V4h16v2M12 4v16m-4 0h8',
  auto: 'm13 2-9 12h7l-1 8 10-13h-8l1-7Z',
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
  pin: 'M14 3l7 7-3 1-4 5v3l-9-9h3l5-4zM9.5 14.5 3 21',
  archive: 'M3 4h18v4H3z M5 8v12h14V8 M10 12h4',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  fork: 'M3 12h4c5 0 5-7 10-7h4m-4-3 4 3-4 3M7 12c5 0 5 7 10 7h4m-4-3 4 3-4 3',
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

export function UploadTile({label, accept, multiple = false, add, small = false,hint}: {
  label:string; accept:string; multiple?:boolean; add:(files:File[])=>void; small?:boolean;hint?:string
}) {
  const ui=useCopy()
  return <label className={'vc-upload' + (small ? ' small' : '')}>
    <input type="file" aria-label={ui(label)} accept={accept} multiple={multiple} onChange={event => {
      add(Array.from(event.target.files ?? []))
      event.target.value = ''
    }}/>
    {multiple && !small ? <span className="vc-upload-icons" aria-hidden="true"><i><VideoIcon name="photo"/></i><i><VideoIcon name="camera"/></i><i><VideoIcon name="audio"/></i></span> : <VideoIcon name={small ? 'plus' : accept === 'video/*' ? 'camera' : 'photo'}/>}
    {!small && <strong>{ui(label)}</strong>}
    {multiple && !small && <small>{hint??'Images, video & audio'}</small>}
  </label>
}
