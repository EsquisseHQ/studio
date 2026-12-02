import { PendingCard, PendingList } from './pending-menu'

const bars = [16, 32, 55, 38, 74, 52, 90, 67, 34, 53, 82, 98, 62, 40, 64, 42, 24, 38, 18]

function Waveform() {
  return <span className="audio-wave">{bars.map((height, i) =>
    <i key={i} style={{height:height + '%'}} />)}</span>
}

export function AudioMenu() {
  return <>
    <div className="image-modes audio-modes">
      <a href="/audio?mode=speech">
        <span className="audio-card-art speech-art" aria-hidden="true"><i /><i /><Waveform /></span>
        <strong>Text to Speech</strong>
      </a>
      <PendingCard name="Voice Change">
        <span className="audio-card-art voice-art" aria-hidden="true"><span className="voice-disc" /><Waveform /><span className="voice-disc" /></span>
      </PendingCard>
    </div>
    <div className="image-menu-columns">
      <section aria-labelledby="audio-features-title">
        <h2 id="audio-features-title">Features</h2>
        <PendingList names={['Translate', 'Music']} className="image-features image-pending-features video-features" />
      </section>
      <section aria-labelledby="audio-models-title">
        <h2 id="audio-models-title">Models</h2>
        <PendingList className="image-models" names={['Timbre 01', 'Alto Studio', 'Echo Draft', 'Chorus XL']} />
      </section>
    </div>
  </>
}
