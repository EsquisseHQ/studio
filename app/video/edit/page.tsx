import {redirect} from 'next/navigation'
import {VideoEditor} from './video-editor'

export const metadata={title:'Edit Video · Esquisse'}
export const dynamic='force-dynamic'

export default async function Page({searchParams}:{searchParams:Promise<{tool?:string,clip?:string,rerun?:string}>}){
  const {tool,clip,rerun}=await searchParams
  if(tool==='upscale'||tool==='effects'){
    const params=new URLSearchParams()
    if(clip)params.set('clip',clip)
    if(rerun)params.set('rerun',rerun)
    redirect('/video/'+tool+(params.size?'?'+params:''))
  }
  return <VideoEditor/>
}
