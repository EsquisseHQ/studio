import { Navigation } from '../../navigation'
import { Dashboard } from './dashboard'
import '../pass.css'
import '../discounts.css'
import './dashboard.css'
import '../../packs/packs.css'
import '../../packs/catalog.css'

export const metadata={title:'Partner dashboard · Esquisse',robots:{index:false,follow:false}}

export default function PartnerDashboard(){
  return <><Navigation/><Dashboard/></>
}
