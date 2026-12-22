import { redirect } from 'next/navigation'
import { VideoCreator } from './video-creator'
import { MotionControl } from './motion/control'

export const metadata = {title:'Video Studio · Esquisse'}
export default async function Page({searchParams}: {searchParams: Promise<{study?: string; mode?: string; model?: string}>}) {
  const {study, mode, model} = await searchParams
  if(mode==='edit')redirect('/video/edit')
  if (mode === 'motion'||model==='Motion Control') {
    return <MotionControl/>
  }
  return <VideoCreator key={study} study={study}/>
}
