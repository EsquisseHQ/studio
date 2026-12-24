import { Navigation } from '../navigation'
import { PackLibrary } from './library'
import './packs.css'
import './catalog.css'

export const metadata={title:'Packs · Esquisse',robots:{index:false,follow:false}}
export default function Page(){
  return <><Navigation/><main className="pk pk-page"><PackLibrary/></main></>
}
