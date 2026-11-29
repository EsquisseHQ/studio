import { useState } from 'react'

const bars = [16, 32, 55, 38, 74, 52, 90, 67, 34, 53, 82, 98, 62, 40, 64, 42, 24, 38, 18]

function Waveform() {
  return <span className="audio-wave">{bars.map((height, i) =>
    <i key={i} style={{height:height + '%'}} />)}</span>
}

export function AudioMenu() {
  const [translate, setTranslate] = useState(false)
  return <>
    <div className="image-modes audio-modes">
      <a href="/audio?mode=speech">
        <span className="audio-card-art speech-art" aria-hidden="true"><i /><i /><Waveform /></span>
        <strong>Text to Speech</strong>
      </a>
      <a href="/audio?mode=voice">
        <span className="audio-card-art voice-art" aria-hidden="true"><span className="voice-disc" /><Waveform /><span className="voice-disc" /></span>
        <strong>Voice Change</strong>
      </a>
    </div>
    <div className="image-menu-columns">
      <section aria-labelledby="audio-features-title">
        <h2 id="audio-features-title">Features</h2>
        <div className="image-features video-features">
          <button type="button" aria-expanded={translate} aria-controls="translate-status" onClick={() => setTranslate(!translate)}>Translate</button>
          <a href="/audio">Music</a>
        </div>
      </section>
      <section aria-labelledby="audio-models-title">
        <h2 id="audio-models-title">Models <small>Mockups</small></h2>
        <ul className="image-models">{['Timbre 01','Alto Studio','Echo Draft','Chorus XL'].map(name => <li key={name}>{name}</li>)}</ul>
      </section>
    </div>
    <div id="translate-status" hidden={!translate} className="video-tool-note" role="status"><strong>Translate · Planned</strong><p>Dub a recording in another language.</p></div>
  </>
}
