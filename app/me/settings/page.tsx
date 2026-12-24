import { Navigation } from '../../navigation'
import { AccountSettings } from './settings'
import './settings.css'
import './panels.css'
import './subscription.css'

export const metadata = {title:'Manage account · Esquisse'}

export default async function Page({searchParams}:{searchParams:Promise<{view?:string}>}) {
  const {view}=await searchParams
  const section=view==='subscription'?'balance':view==='sessions'||view==='balance'||view==='usage'?view:'profile'
  return <><Navigation/><AccountSettings section={section}/></>
}
