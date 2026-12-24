import { Navigation } from '../navigation'
import { HubBar, HubFooter } from './controls'
import { HubLanguage } from './hub-language'
import './hub.css'

export default function HubLayout({children}:{children:React.ReactNode}) {
  return <div className="hc-shell" id="hub-top">
    <Navigation/>
    <main className="hc">
      <HubLanguage><HubBar/>
      {children}
      <HubFooter/></HubLanguage>
    </main>
  </div>
}
