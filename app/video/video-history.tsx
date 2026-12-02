import { useState, type CSSProperties } from 'react'
import { studies } from '../../lib/catalog'
import { matchesPeriod } from '../image/gallery-date-filter'
import { HistoryControls, type HistoryFilters, type HistoryLayout } from './history-controls'
import type { Draft } from './video-creator'
import { FilePreview, VideoIcon } from './video-media'
import '../gallery-controls.css'

const prompts:Record<string,string> = {
  coupe:'Track the coupe through the tunnel. Keep the rear lights sharp as the warm reflections slide across the bodywork.',
  concrete:'Push slowly toward the opening in the concrete arch. Let the sunlit edges frame the blue sky.',
  wave:'Ease back from the crest of the wave as the spray catches the last light.'
}
type Card = {id:string;name:string;model:string;prompt:string;poster?:string;draft?:Draft}
const samples:Card[] = studies.video.map(shot => ({id:shot.id,name:shot.name,model:'Motion Studies',prompt:prompts[shot.id],poster:'/studies/'+shot.art+'.webp'}))

function HistoryCard({card,liked,toggleLiked,download,failed,onFailure,openStudy}: {
  card:Card;liked:boolean;toggleLiked:()=>void;download:()=>void;failed:boolean;onFailure:()=>void;openStudy:()=>void
}) {
  const [index,setIndex] = useState(0)
  const [details,setDetails] = useState(true)
  const {id,name,model,prompt,poster,draft} = card
  const file = draft?.media[index]
  const asset = '/media/'+id+'.mp4'
  const tags = draft ? [draft.quality,draft.duration,draft.ratio,draft.sound ? 'Sound on' : 'Sound off',draft.mode,'×'+draft.count] : ['MP4','24 fps','16:9']
  const ratio = draft?.ratio.includes(':') ? draft.ratio.replace(':',' / ') : '16 / 9'
  return <article id={'shot-'+id} aria-label={name} className="vc-review" data-details={details} style={{'--shot-ratio':ratio} as CSSProperties}>
    <div className="vc-stage" onErrorCapture={event => {
      if (event.target instanceof HTMLMediaElement || event.target instanceof HTMLImageElement) onFailure()
    }}>
      {failed ? <div className="vc-message"><VideoIcon name="film"/><h2>Preview unavailable</h2></div> : draft ? file ? <FilePreview file={file} large/> :
        <div className="vc-message"><VideoIcon name="film"/><h2>Text-only draft</h2><p>{prompt}</p></div> :
        <video ref={element => {if (element?.error) onFailure()}} onError={onFailure} controls playsInline preload="metadata"
          src={asset} poster={poster} aria-label={'Play '+name}/>}
      <div className="vc-actions"><button title="Favorite" aria-label="Favorite shot" aria-pressed={liked} onClick={toggleLiked}><VideoIcon name="heart"/></button>
        {!draft && <a aria-label="Download MP4" title="Download MP4" href={asset} download onClick={download}><VideoIcon name="download"/></a>}
        <button title="Shot details" aria-label="Show shot details" aria-pressed={details} onClick={() => setDetails(!details)}><VideoIcon name="detail"/></button></div>
    </div>
    {details && <aside className="vc-inspector"><div className="vc-model"><VideoIcon name="film"/>{model}</div>
      <h2>{draft ? name : <a href={'/video?study='+id} onClick={event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
        event.preventDefault();openStudy()
      }}>{name}</a>}</h2><p>{prompt}</p>
      {draft && draft.media.length > 0 && <div className="vc-files">{draft.media.map((item,i) => <button key={i} aria-label={'Preview '+item.name}
        aria-pressed={index === i} onClick={() => setIndex(i)}><FilePreview file={item}/></button>)}</div>}
      <div className="vc-tags">{tags.map(tag => <span key={tag}>{tag}</span>)}</div>
      <div className="vc-caption">{draft ? new Date(draft.createdAt).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'}) : 'Esquisse · Sample shot'}</div>
    </aside>}
  </article>
}

export function VideoHistory({drafts,study,filters,setFilters,help,setHelp}: {
  drafts:Draft[];study?:string;filters:HistoryFilters;setFilters:(value:HistoryFilters)=>void;help:boolean;setHelp:(value:boolean)=>void
}) {
  const [layout,setLayout] = useState<HistoryLayout>('list')
  const [size,setSize] = useState(2)
  const [liked,setLiked] = useState<string[]>([])
  const [downloads,setDownloads] = useState<string[]>([])
  const [failed,setFailed] = useState<string[]>([])
  const [activeStudy,setActiveStudy] = useState(study)
  const cards:Card[] = [
    ...drafts.map(draft => ({id:draft.id,name:'Video draft',prompt:draft.prompt,model:draft.model,draft})),
    ...samples.filter(item => item.id === activeStudy),...samples.filter(item => item.id !== activeStudy)
  ]
  const today = new Date()
  const visible = cards.filter(card => (!filters.models?.length || filters.models.includes(card.model))
    && matchesPeriod(filters.period,card.draft?.createdAt,today)
    && (!filters.liked || liked.includes(card.id)) && (!filters.downloaded || downloads.includes(card.id))
    && (!filters.hideFailed || !failed.includes(card.id)))
  return <>
    <header className="vc-toolbar">
      <button aria-pressed={!help} onClick={() => setHelp(false)}><VideoIcon name="folder"/>History</button>
      <button aria-pressed={help} onClick={() => setHelp(true)}><VideoIcon name="book"/>How it works</button>
      {!help && <HistoryControls filters={filters} change={setFilters} layout={layout} setLayout={setLayout} size={size} setSize={setSize}/>}
    </header>
    {help ? <div className="vc-message"><VideoIcon name="film"/><h2>Compose a video draft</h2><p>Add references or opening and closing frames, describe the movement, then choose Preview draft. Drafts stay in this tab until you leave. The sample shots are playable videos.</p></div> :
      visible.length ? <div className="vc-feed" data-layout={layout} style={{
        '--card-width':['170px','240px','320px','480px','100vw'][size],
        '--list-height':[36,52,72,84,96][size]+'dvh',
        '--mobile-list-height':[42,52,65,85,110][size]+'vw'
      } as CSSProperties}><div className="vc-feed-cards">
        {visible.map(card => <HistoryCard key={card.id} card={card} liked={liked.includes(card.id)} failed={failed.includes(card.id)}
          openStudy={() => {setActiveStudy(card.id);setLayout('list');requestAnimationFrame(() => document.getElementById('shot-'+card.id)?.scrollIntoView({block:'nearest'}))}}
          toggleLiked={() => setLiked(ids => ids.includes(card.id) ? ids.filter(id => id !== card.id) : [...ids,card.id])}
          onFailure={() => setFailed(ids => ids.includes(card.id) ? ids : [...ids,card.id])}
          download={() => setDownloads(ids => ids.includes(card.id) ? ids : [...ids,card.id])}/>)}
      </div></div> : <div className="vc-message"><VideoIcon name="filter"/><h2>No matching videos</h2><button onClick={() => setFilters({})}>Clear filters</button></div>}
  </>
}
