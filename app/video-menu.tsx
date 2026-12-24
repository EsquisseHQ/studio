import { useCopy } from './i18n'
import Link from 'next/link'
import { useState, type ReactNode } from 'react'
import { videoModels } from './video/video-models'
import { SeriesMark } from './video/video-model-picker'
import { imageToolUrl } from '../lib/image-tools'

const features = [
  {name:'Upscale', href:'/video/upscale', icon:'M14 4h6v6 M20 4l-7 7 M10 20H4v-6 M4 20l7-7'},
  {name:'Effects', href:'/video/effects', icon:'M3 18 14 7l3 3L6 21z M11 10l3 3 M6 3v5 M3.5 5.5h5 M19 2v4 M17 4h4 M19 14v6 M16 17h6'},
  {name:'Canvas', href:imageToolUrl('canvas'), icon:'M3 9h6v6H3z M16 3h5v5h-5z M16 16h5v5h-5z M9 12h1a3 3 0 0 0 3-3v-1a2.5 2.5 0 0 1 2.5-2.5h.5 M9 12h1a3 3 0 0 1 3 3v1a2.5 2.5 0 0 0 2.5 2.5h.5'},
]
// Keep one shortcut per series up front and expose every variant under More.
const featured = videoModels.filter((model,index) =>
  videoModels.findIndex(item => item.series === model.series) === index)
const models = [...featured,...videoModels.filter(model => !featured.includes(model))]

function VideoColumn({title,limit,children}:{title:'Features'|'Models';limit:number;children:ReactNode[]}) {
  const ui=useCopy()
  const [expanded,setExpanded]=useState(false)
  const id='video-'+title.toLowerCase()
  return <section aria-labelledby={id+'-title'}>
    <h2 id={id+'-title'}>{ui(title)}</h2>
    <ul id={id}>{expanded?children:children.slice(0,limit)}</ul>
    {children.length>limit&&<button className="video-more" type="button" aria-expanded={expanded}
      aria-controls={id} onClick={()=>setExpanded(value=>!value)}>
      {expanded?ui("Less"):ui("More")}<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>
    </button>}
  </section>
}

export function VideoMenu() {
  const ui=useCopy()
  return <>
    <div className="image-modes video-modes">
      <Link href="/video"><img src="/studies/wave.webp" alt=""/><strong>{ui("Create Video")}</strong></Link>
      <Link prefetch href="/video/edit"><img src="/studies/portrait.webp" alt=""/><strong>{ui("Edit Video")}</strong></Link>
      <Link href="/video?mode=motion"><img src="/motion/groove.webp" alt=""/><strong>{ui("Motion Control")}</strong></Link>
    </div>
    <div className="video-menu-columns">
      <VideoColumn title="Features" limit={featured.length}>
        {features.map(({name,icon,href})=><li key={name}>
          <Link href={href}><svg aria-hidden="true" viewBox="0 0 24 24"><path d={icon}/></svg><span>{ui(name)}</span></Link>
        </li>)}
      </VideoColumn>
      <VideoColumn title="Models" limit={featured.length}>
        {models.map(model=>
          <li key={model.name}>
            <Link href={'/video?model='+encodeURIComponent(model.name)} prefetch={false}>
              <SeriesMark series={model.series}/><span>{model.name}</span>
            </Link>
          </li>)}
      </VideoColumn>
    </div>
  </>
}
