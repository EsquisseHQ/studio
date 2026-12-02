import { useState } from 'react'
import { PendingCard, PendingList } from './pending-menu'

const modes = [
  { name: 'Edit Video', art: 'concrete' },
  { name: 'Motion Control', art: 'coupe' }
]
const features = [
  'Editing Room', 'Upscale', 'Click to Ad', 'Reframe', 'Intone', 'Shorts Maker',
  'Faceless Channel', 'Short Series', 'Effects', 'Canvas', 'Video Remix'
]

export function VideoMenu() {
  const [more, setMore] = useState(false)
  return <>
    <div className="image-modes video-modes"><a href="/video"><img src="/studies/wave.webp" alt=""/><strong>Create Video</strong></a>{modes.map(mode =>
      <PendingCard key={mode.name} name={mode.name}><img src={'/studies/' + mode.art + '.webp'} alt="" /></PendingCard>
    )}</div>
    <div className="image-menu-columns">
      <section aria-labelledby="video-features-title">
        <h2 id="video-features-title">Features</h2>
        <PendingList names={more ? features : features.slice(0, 5)} className="image-features image-pending-features video-features" />
        <button className="video-more" type="button" aria-expanded={more} onClick={() => setMore(!more)}>{more ? 'Less' : 'More'}</button>
      </section>
      <section aria-labelledby="video-models-title">
        <h2 id="video-models-title">Models</h2>
        <PendingList className="image-models" names={['Frame 01', 'Frame Swift', 'Orbit Motion', 'Reel Draft', 'Vela Studio']} />
      </section>
    </div>
  </>
}
