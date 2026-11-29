import { Navigation } from '../navigation'
import { PlanPicker } from './plan-picker'
import './upgrade.css'

export const metadata = { title: 'Upgrade · Esquisse' }

export default function UpgradePage() {
  return <><Navigation /><main className="upgrade-page">
    <header className="upgrade-hero">
      <h1>Choose your plan</h1>
      <p>Explore the free studio and preview plans for creators and teams.</p>
    </header>
    <PlanPicker />
  </main></>
}
