import { Navigation } from '../../navigation'
import { PackLanding } from '../../packs/landing'
import '../../packs/packs.css'
import '../../packs/catalog.css'

export const metadata={title:'After Hours · @lumen · Pack',robots:{index:false,follow:false}}
export default function SampleReferral(){
  return <><Navigation/><PackLanding id="lumen"/></>
}
