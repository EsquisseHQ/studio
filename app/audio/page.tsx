import { MediaStudio } from '../media-studio'
import { Navigation } from '../navigation'
import { SpeechPreview, VoicePreview } from './voice-preview'
import { SpeechStudio } from './speech-studio'

export const metadata = {title:'Audio Studio · Esquisse'}
export default async function Page({searchParams}: {searchParams: Promise<{study?: string; mode?: string}>}) {
  const {study, mode} = await searchParams
  if (mode === 'speech') return <><Navigation/><SpeechStudio/></>
  if (mode === 'device' || mode === 'voice') {
    const speech = mode === 'device'
    return <><Navigation /><main className="workspace">
      <div className="page-head"><h1>{speech ? 'Text to Speech' : 'Voice Change'}</h1></div>
      {speech ? <SpeechPreview /> : <VoicePreview />}
    </main></>
  }
  return <MediaStudio medium="audio" selected={study}/>
}
