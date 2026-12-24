import { Navigation } from '../navigation'
import { Wallet } from './wallet'
import './wallet.css'

export const metadata = { title: 'Top up · Esquisse' }

export default function TopUpPage() {
  return <><Navigation/><Wallet/></>
}
