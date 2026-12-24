import { Navigation } from '../../navigation'
import { PackLanding } from '../landing'
import '../packs.css'
import '../catalog.css'

export const metadata={title:'Pack · Esquisse',robots:{index:false,follow:false}}
export default async function Page({params}:{params:Promise<{id:string}>}){
  const {id}=await params
  return <><Navigation/><PackLanding id={id}/></>
}
