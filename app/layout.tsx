import { CopyProvider } from './i18n'
import { DisplayCurrencyProvider } from './display-currency'
import type { Metadata } from 'next'
import localFont from 'next/font/local'
import './studio.css'
import './workspace.css'
import './account.css'
import './interface-demo.css'

const instrument = localFont({
  src:'./fonts/instrument-sans.ttf', weight:'400 700', variable:'--font-instrument', display:'swap'
})

export const metadata: Metadata = { title: 'Image Studio · Esquisse', description: 'Image, video and audio studios, model catalog and pricing.' }

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={instrument.variable}><body><CopyProvider><DisplayCurrencyProvider>{children}</DisplayCurrencyProvider></CopyProvider></body></html>
}
