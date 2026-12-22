import { MediaStudio } from '../media-studio'
import { Navigation } from '../navigation'
import { SpeechPreview, VoicePreview } from './voice-preview'
import { SpeechStudio } from './speech-studio'
import { MusicStudio } from './music-studio'

export const metadata = {title:'Audio Studio · Esquisse'}
export default async function Page({searchParams}: {searchParams: Promise<{study?: string; mode?: string;model?:string}>}) {
  const {study, mode,model} = await searchParams
  if(mode==='music'||(!mode&&!study))return <><Navigation/><MusicStudio/></>
  if (mode==='speech'||mode==='voice'||mode==='translate'||mode==='sfx') return <><Navigation/><SpeechStudio mode={mode} model={model}/></>
  if (mode === 'device' || mode === 'device-voice') {
    const speech = mode === 'device'
    return <><Navigation /><main className="workspace">
      <div className="page-head"><h1>{speech ? 'Text to Speech' : 'Voice Change'}</h1></div>
      {speech ? <SpeechPreview /> : <VoicePreview />}
    </main></>
  }
  return <MediaStudio medium="audio" selected={study}/>
}
