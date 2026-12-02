import { VideoCreator } from './video-creator'
import { Navigation } from '../navigation'
import { ClipPreview } from './clip-preview'

export const metadata = {title:'Video Studio · Esquisse'}
export default async function Page({searchParams}: {searchParams: Promise<{study?: string; mode?: string}>}) {
  const {study, mode} = await searchParams
  if (mode === 'edit' || mode === 'motion') {
    const motion = mode === 'motion'
    return <><Navigation/><main className="workspace">
      <div className="page-head"><h1>{motion ? 'Motion Control' : 'Edit Video'}</h1></div>
      <ClipPreview motion={motion} />
    </main></>
  }
  return <><Navigation/><VideoCreator key={study} study={study}/></>
}
