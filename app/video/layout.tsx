import type {ReactNode} from 'react'
import {Navigation} from '../navigation'
import {VideoSession} from './video-session'
import '../image/edit/drawing.css'
import '../gallery-controls.css'
import './video.css'
import './edit/edit.css'
import './edit/gallery.css'
import './motion/motion.css'
import './studio-tabs.css'
import './upscale/upscale.css'
import './effects/effects.css'

export default function Layout({children}:{children:ReactNode}){
  return <><Navigation/><VideoSession>{children}</VideoSession></>
}
