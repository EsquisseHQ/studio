import { MediaStudio } from '../media-studio'
import { Navigation } from '../navigation'
import { SpeechPreview, VoicePreview } from './voice-preview'

export const metadata = {title:'Audio Studio · Esquisse'}
export default async function Page({searchParams}: {searchParams: Promise<{study?: string; mode?: string}>}) {
  const {study, mode} = await searchParams
  if (mode === 'speech' || mode === 'voice') {
    const speech = mode === 'speech'
    return <><Navigation /><main className="workspace">
      <div className="page-head"><h1>{speech ? 'Text to Speech' : 'Voice Change'}</h1></div>
      {speech ? <SpeechPreview /> : <VoicePreview />}
    </main></>
  }
  return <MediaStudio medium="audio" selected={study}/>
}
