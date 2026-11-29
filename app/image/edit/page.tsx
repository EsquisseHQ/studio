import { Navigation } from '../../navigation'
import { imageTools } from '../../../lib/image-tools'
import { Editor } from './editor'
import './edit.css'

export default async function EditPage({searchParams}: {searchParams: Promise<{tool?: string}>}) {
  const {tool} = await searchParams
  const selected = imageTools.find(entry => entry.id === tool)
  return <><Navigation /><main className="workspace editor">

    <Editor key={selected?.id || 'edit'} initialTool={selected?.id || 'edit'} />
  </main></>
}
