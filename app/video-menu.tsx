import { useState } from 'react'

const modes = [
  { name: 'Create Video', href: '/video', art: 'wave' },
  { name: 'Edit Video', href: '/video?mode=edit', art: 'concrete' },
  { name: 'Motion Control', href: '/video?mode=motion', art: 'coupe' }
]

const features = [
  ['Editing Room', 'Preview a clip and scrub through the footage.'],
  ['Upscale', 'Increase the resolution of a clip.'],
  ['Click to Ad', 'Build a product video from a product link.'],
  ['Reframe', 'Adapt the composition to a different aspect ratio.'],
  ['Intone', 'Match a voice performance to a shot.'],
  ['Shorts Maker', 'Create a short video with your character, voice and style.'],
  ['Faceless Channel', 'Plan narrated episodes with a consistent voice and visual style.'],
  ['Short Series', 'Turn one idea into a series of short video episodes.'],
  ['Effects', 'Apply a visual effect to footage.'],
  ['Canvas', 'Arrange shots on a visual board.'],
  ['Video Remix', 'Remix your footage with the motion or style of a reference.']
] as const

export function VideoMenu() {
  const [more, setMore] = useState(false)
  const [selection, setSelection] = useState<number | null>(null)
  return <>
    <div className="image-modes video-modes">{modes.map(mode =>
      <a key={mode.href} href={mode.href}><img src={'/studies/' + mode.art + '.webp'} alt="" /><strong>{mode.name}</strong></a>
    )}</div>
    <div className="image-menu-columns">
      <section aria-labelledby="video-features-title">
        <h2 id="video-features-title">Features</h2>
        <div className="image-features video-features">
          <a href="/video?mode=edit">{features[0][0]}</a>
          {features.slice(1, more ? undefined : 5).map(([name, hint], i) =>
            <button type="button" key={name} title={hint} aria-pressed={selection === i + 1}
              onClick={() => setSelection(selection === i + 1 ? null : i + 1)}>{name}</button>)}
        </div>
        <button className="video-more" type="button" aria-expanded={more}
          onClick={() => { setMore(!more); if (more && selection !== null && selection >= 5) setSelection(null) }}>{more ? 'Less' : 'More'}</button>
      </section>
      <section aria-labelledby="video-models-title">
        <h2 id="video-models-title">Models <small>Mockups</small></h2>
        <ul className="image-models">{['Frame 01','Frame Swift','Orbit Motion','Reel Draft','Vela Studio'].map(name => <li key={name}>{name}</li>)}</ul>
      </section>
    </div>
    {selection !== null && <div className="video-tool-note" role="status"><strong>{features[selection][0]} · Planned</strong><p>{features[selection][1]}</p></div>}
  </>
}
