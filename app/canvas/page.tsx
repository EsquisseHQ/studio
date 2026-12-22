import {Navigation} from '../navigation'
import {CanvasApp} from './canvas-app'
import './canvas.css'

export const metadata={title:'Canvas · Esquisse'}
export default function CanvasPage(){
  return <><Navigation/><CanvasApp/></>
}
