import { Label } from '../i18n'
import { useState, type CSSProperties } from 'react'
import {sampleShots,sampleTags,ShotDetails,shotSizes} from './shot-details'
import { matchesPeriod } from '../image/gallery-date-filter'
import { HistoryControls, type HistoryFilters, type HistoryLayout } from './history-controls'
import type { Draft } from './video-creator'
import { FilePreview, VideoIcon } from './video-media'
import {Community,type ClipUse} from './community'
import {GenerationsButton,useVideoState} from './video-session'
import '../gallery-controls.css'

type Card = {id:string;name:string;model:string;prompt:string;poster?:string;draft?:Draft}

function HistoryCard({card,liked,toggleLiked,download,failed,onFailure,openStudy}: {
  card:Card;liked:boolean;toggleLiked:()=>void;download:()=>void;failed:boolean;onFailure:()=>void;openStudy:()=>void
}) {
  const [index,setIndex] = useState(0)
  const [details,setDetails] = useState(true)
  const {id,name,prompt,poster,draft} = card
  const file = draft?.media[index]
  const asset = '/media/'+id+'.mp4'
  const tags = draft ? [draft.quality,draft.duration,draft.ratio,draft.sound ? 'Sound on' : 'Sound off',draft.mode,'×'+draft.count] : sampleTags
  const ratio = draft?.ratio.includes(':') ? draft.ratio.replace(':',' / ') : '16 / 9'
  return <article id={'shot-'+id} aria-label={name} className="vc-review" data-details={details} style={{'--shot-ratio':ratio} as CSSProperties}>
    <div className="vc-stage" onErrorCapture={event => {
      if (event.target instanceof HTMLMediaElement || event.target instanceof HTMLImageElement) onFailure()
    }}>
      {failed ? <div className="vc-message"><VideoIcon name="film"/><h2><Label text="Preview unavailable"/></h2></div> : draft ? file ? <FilePreview file={file} large/> :
        <div className="vc-message"><VideoIcon name="film"/><h2><Label text="Text-only draft"/></h2><p>{prompt}</p></div> :
        <video ref={element => {if (element?.error) onFailure()}} onError={onFailure} controls playsInline preload="metadata"
          src={asset} poster={poster} aria-label={'Play '+name}/>}
      <div className="vc-actions"><button title="Favorite" aria-label="Favorite shot" aria-pressed={liked} onClick={toggleLiked}><VideoIcon name="heart"/></button>
        {!draft && <a aria-label="Download MP4" title="Download MP4" href={asset} download onClick={download}><VideoIcon name="download"/></a>}
        <button title="Shot details" aria-label="Show shot details" aria-pressed={details} onClick={() => setDetails(!details)}><VideoIcon name="detail"/></button></div>
    </div>
    {details && <ShotDetails model={draft?.model} prompt={prompt} tags={tags} date={draft?.createdAt}
      title={draft ? name : <a href={'/video?study='+id} onClick={event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
        event.preventDefault();openStudy()
      }}>{name}</a>}>
      {draft && draft.media.length > 0 && <div className="vc-files">{draft.media.map((item,i) => <button key={i} aria-label={'Preview '+item.name}
        aria-pressed={index === i} onClick={() => setIndex(i)}><FilePreview file={item}/></button>)}</div>}
    </ShotDetails>}
  </article>
}

export type HistoryView='generations'|'community'|'help'
export function VideoHistory({drafts,study,filters,setFilters,view,setView,use}: {
  drafts:Draft[];study?:string;filters:HistoryFilters;setFilters:(value:HistoryFilters)=>void;view:HistoryView;setView:(value:HistoryView)=>void;use:(file:File,mode:ClipUse)=>void
}) {
  const [layout,setLayout] = useVideoState<HistoryLayout>('create.layout','list')
  const [size,setSize] = useVideoState('create.size',2)
  const [liked,setLiked] = useVideoState<string[]>('create.liked',[])
  const [downloads,setDownloads] = useVideoState<string[]>('create.downloads',[])
  const [failed,setFailed] = useState<string[]>([])
  const [activeStudy,setActiveStudy] = useVideoState('create.study',study)
  const cards:Card[] = [
    ...drafts.map(draft => ({id:draft.id,name:'Video draft',prompt:draft.prompt,model:draft.model,draft})),
    ...sampleShots.filter(item => item.id === activeStudy),...sampleShots.filter(item => item.id !== activeStudy)
  ]
  const today = new Date()
  const visible = cards.filter(card => (!filters.models?.length || filters.models.includes(card.model))
    && matchesPeriod(filters.period,card.draft?.createdAt,today)
    && (!filters.liked || liked.includes(card.id)) && (!filters.downloaded || downloads.includes(card.id))
    && (!filters.hideFailed || !failed.includes(card.id)))
  return <>
    <header className="vc-toolbar">
      <GenerationsButton selected={view==='generations'} show={()=>setView('generations')}/>
      <button aria-pressed={view==='community'} onClick={()=>setView('community')}><VideoIcon name="web"/><Label text="Community"/></button>
      <button aria-pressed={view==='help'} onClick={()=>setView('help')}><VideoIcon name="book"/><Label text="How it works"/></button>
      {view==='generations' && <HistoryControls filters={filters} change={setFilters} layout={layout} setLayout={setLayout} size={size} setSize={setSize}/>}
    </header>
    {view==='community'?<Community use={use}/>:view==='help' ? <div className="vc-message">
      <VideoIcon name="film"/><h2><Label text="Compose a video draft"/></h2>
      <p><Label text="Choose References to combine media, or Frames to set the opening and closing images. Edit changes a source clip. Extend continues the action after the last frame."/></p>
      <p><Label text="Upload a clip or pick one from Community, describe the shot and select Preview draft. My generations keeps your drafts until you leave Video or reload."/></p>
      <button onClick={()=>setView('community')}><Label text="Browse community clips"/></button></div> :
      visible.length ? <div className="vc-feed" data-layout={layout} style={shotSizes(size)}><div className="vc-feed-cards">
        {visible.map(card => <HistoryCard key={card.id} card={card} liked={liked.includes(card.id)} failed={failed.includes(card.id)}
          openStudy={() => {setActiveStudy(card.id);setLayout('list');requestAnimationFrame(() => document.getElementById('shot-'+card.id)?.scrollIntoView({block:'nearest'}))}}
          toggleLiked={() => setLiked(ids => ids.includes(card.id) ? ids.filter(id => id !== card.id) : [...ids,card.id])}
          onFailure={() => setFailed(ids => ids.includes(card.id) ? ids : [...ids,card.id])}
          download={() => setDownloads(ids => ids.includes(card.id) ? ids : [...ids,card.id])}/>)}
      </div></div> : <div className="vc-message"><VideoIcon name="filter"/><h2><Label text="No matching videos"/></h2><button onClick={() => setFilters({})}><Label text="Clear filters"/></button></div>}
  </>
}
