import {VideoEditor} from '../edit/video-editor'

export const metadata={title:'Video Effects · Esquisse'}
export const dynamic='force-dynamic'

export default function Page(){
  return <VideoEditor standalone="effects"/>
}
