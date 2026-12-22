import { Navigation } from '../navigation'
import { HubBar } from './controls'
import { home } from './guides'
import './hub.css'

export default function HubLayout({children}:{children:React.ReactNode}) {
  return <div className="hc-shell" id="hub-top">
    <Navigation/>
    <main className="hc">
      <HubBar/>
      {children}
      <footer className="hc-foot">
        <a href="/">Esquisse</a>
        <a href={home}>Help Center</a>
        <a href="/docs">API docs</a>
        <a href={home+'/llms.txt'}>For agents ↗</a>
        <a href="#hub-top">Back to top ↑</a>
      </footer>
    </main>
  </div>
}
