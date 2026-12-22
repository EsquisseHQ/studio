import {preferredNanoRoute} from '../../../lib/nano-provider'
import {Navigation} from '../../navigation'
import {Swap} from './swap'
import '../creation.css'
import '../edit/drawing.css'
import './swap.css'

export const dynamic='force-dynamic'
export const metadata={title:'Face Swap · Esquisse'}

export default function SwapPage(){
  return <><Navigation/><Swap route={preferredNanoRoute()}/></>
}
