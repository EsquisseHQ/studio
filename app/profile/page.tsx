import { Navigation } from '../navigation'
import { CreatorProfile } from './creator-profile'
import './profile.css'

export const metadata = {title:'Profile · Esquisse'}

export default function ProfilePage() {
  return <><Navigation/><CreatorProfile/></>
}
