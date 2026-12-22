import {CanvasApp} from '../canvas-app'
import '../../image/edit/drawing.css'
import '../canvas.css'
import '../editor.css'

export const metadata={title:'Canvas · Esquisse'}
export default async function Page({params}:{params:Promise<{id:string}>}){
  return <CanvasApp id={(await params).id}/>
}
