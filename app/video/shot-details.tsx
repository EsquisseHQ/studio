import type {CSSProperties,ReactNode} from 'react'
import {studies} from '../../lib/catalog'
import {VideoIcon} from './video-media'

const prompts:Record<string,string> = {
  coupe:'Track the coupe through the tunnel. Keep the rear lights sharp as the warm reflections slide across the bodywork.',
  concrete:'Push slowly toward the opening in the concrete arch. Let the sunlit edges frame the blue sky.',
  wave:'Ease back from the crest of the wave as the spray catches the last light.'
}
export const sampleLabel='Sample videos'
export const sampleShots=studies.video.map(shot=>({
  id:shot.id,name:shot.name,model:sampleLabel,prompt:prompts[shot.id],poster:'/studies/'+shot.art+'.webp'
}))
export const sampleTags=['MP4','24 fps','16:9']

export function shotSizes(size:number){
  return {
    '--card-width':['min(170px,calc(50vw - 24px))','240px','320px','480px','100vw'][size],
    '--list-height':[36,52,72,84,96][size]+'dvh',
    '--mobile-list-height':[42,52,65,85,110][size]+'vw'
  } as CSSProperties
}

export function ShotDetails({title,model,prompt,tags,date,children,actions}:{
  title:ReactNode;model?:string;prompt:string;tags:string[];date?:string|number;children?:ReactNode;actions?:ReactNode
}){
  return <aside className="vc-inspector">
    {model&&<div className="vc-model"><VideoIcon name="film"/>{model}</div>}
    <h2>{title}</h2>
    {prompt&&<p>{prompt}</p>}
    {children}
    <div className="vc-tags">{tags.map(tag=><span key={tag}>{tag}</span>)}</div>
    {actions}
    <div className="vc-caption">{date?new Date(date).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'}):'Esquisse · Sample shot'}</div>
  </aside>
}
