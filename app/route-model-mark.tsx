import { catalogModels } from '../lib/language-models'
import { speechModels } from '../lib/speech-catalog'
import { studioImageModels } from '../lib/studio-image-models'
import { AudioIcon, SoundMark } from './audio/marks'
import { ModelMark } from './image/model-mark'
import { ProviderMark } from './models/provider-mark'
import { SeriesMark } from './video/series-mark'
import { videoModels } from './video/video-models'

function ModelGlyph({name,modelId}:{name:string;modelId?:string}) {
  const icon=catalogModels.find(m=>m.id===modelId)?.icon
  if(icon && !name.includes(' + '))return <ProviderMark icon={icon}/>
  const image=studioImageModels.find(m=>m.name===name)
  if(image)return <ModelMark id={image.id}/>
  const video=videoModels.find(m=>m.name===name)
  if(video)return <SeriesMark series={video.series}/>
  const speech=Object.values(speechModels).find(m=>m.name===name)
  if(speech)return <SoundMark name={speech.family}/>
  if(/music|song/i.test(name))return <SoundMark name="Music"/>
  if(/sound effect|sfx/i.test(name))return <SoundMark name="SFX"/>
  if(/translat|dubbing/i.test(name))return <SoundMark name="Translate"/>
  if(/voice/i.test(name))return <AudioIcon name="voice"/>
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
    <path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5"/>
  </svg>
}

export function RouteModelMark({name='',modelId}:{name?:string;modelId?:string}) {
  return <span aria-hidden="true" className="generation-glyph"><ModelGlyph name={name} modelId={modelId}/></span>
}
