import { useEffect, useRef, type ReactNode } from 'react'
import { VideoIcon } from '../video/video-media'
import type { LibraryAsset } from './library-data'

export function downloadName(item:LibraryAsset) {
  if(item.receipt) return undefined
  if(item.take) return 'esquisse-'+item.id+'.'+(item.take.settings.format || 'mp3')
  if(item.reference) return item.name.replace(/\.[^.]+$/,'')+'.'+(item.src.startsWith('data:image/jpeg')?'jpg':'webp')
  return item.name
}

export function LibraryDialog({title,close,children,wide=false}:{title:string;close:()=>void;children:ReactNode;wide?:boolean}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(()=>{const el=dialog.current!;el.showModal();return ()=>el.close()},[])
  return <dialog className={'al-dialog'+(wide?' al-preview':'')} ref={dialog} aria-label={title} onCancel={close}
    onClick={e=>{if(e.target===dialog.current) close()}}>
    <div><header><strong>{title}</strong><button aria-label="Close dialog" onClick={close}><VideoIcon name="close"/></button></header>{children}</div>
  </dialog>
}

export function Media({item,preview=false}:{item:LibraryAsset;preview?:boolean}) {
  if(item.type==='image') return <img loading="lazy" src={item.src} alt={preview?item.name:''}/>
  if(item.type==='video') return <><video src={item.src} controls={preview} muted={!preview} playsInline preload="metadata"/>
    {!preview && <span className="al-play">▶</span>}</>
  return <div className="al-audio"><VideoIcon name="audio"/>{preview?<audio controls src={item.src}/>:<span>{item.name}</span>}</div>
}

export function AssetTile({item,selected,toggle,open,liked,like,trash,trashed,project}:{
  item:LibraryAsset;selected:boolean;toggle:()=>void;open:()=>void;liked:boolean;like:()=>void;trash:()=>void;trashed:boolean;project:()=>void
}) {
  return <article className="al-tile" data-selected={selected}>
    <button className="al-open" aria-label={'Preview '+item.name} title={item.name} onClick={open}><Media item={item}/></button>
    <input className="al-select" aria-label={'Select '+item.name} type="checkbox" checked={selected} onChange={toggle}/>
    <div className="al-actions">
      {!trashed && <button aria-label={'Favourite '+item.name} aria-pressed={liked} title="Favourite" onClick={like}><VideoIcon name="heart"/></button>}
      <a aria-label={'Download '+item.name} title="Download" href={item.download} download={downloadName(item)}><VideoIcon name="download"/></a>
      {!trashed && <button title="Add to project" aria-label={'Add '+item.name+' to project'} onClick={project}><VideoIcon name="folderPlus"/></button>}
      <button title={trashed?'Restore':'Move to trash'} aria-label={(trashed?'Restore ':'Trash ')+item.name} onClick={trash}><VideoIcon name={trashed?'clock':'trash'}/></button>
    </div>
  </article>
}
