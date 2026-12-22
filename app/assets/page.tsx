import { Navigation } from '../navigation'
import { RenderLibrary } from './render-library'
import './assets.css'

export const metadata = {title:'My renders · Esquisse'}

export default function AssetsPage() {
  return <><Navigation/><RenderLibrary/></>
}
