import { redirect } from 'next/navigation'
import { preferredNanoRoute } from '../../../lib/nano-provider'
import { imageTools } from '../../../lib/image-tools'
import { Layers } from './layers'
import '../creation.css'
import './edit.css'
import './panels.css'
import './drawing.css'

export const metadata={title:'Edit Image · Esquisse Layers'}

export default async function EditPage({searchParams}: {searchParams: Promise<{tool?: string,project?:string}>}) {
  const {tool,project} = await searchParams
  if(tool==='face-swap'&&!project)redirect('/image/face-swap')
  const selected = imageTools.find(entry => entry.id === tool)
  return <Layers key={tool} initialTool={selected?.id} nanoRoute={preferredNanoRoute()}/>
}
