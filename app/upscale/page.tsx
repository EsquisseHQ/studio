import {Navigation} from '../navigation'
import {Upscale} from './upscale'
import '../image/edit/drawing.css'
import './upscale.css'

export const metadata={title:'Upscale · Esquisse'}

export default function UpscalePage(){
  return <div className="up-page"><Navigation/><Upscale/></div>
}
