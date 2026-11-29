import { Navigation } from '../navigation'
import { studies } from '../../lib/catalog'

export const metadata = { title: 'Shot · Esquisse' }

export default function CommunityPage() {
  return <><Navigation /><main className="workspace directory">
    <div className="page-head"><h1>Shot</h1></div>
    <div className="image-modes studios-grid" aria-label="Studio examples">
      {studies.video.map(shot => <a key={shot.id} href={'/video?study=' + shot.id}>
        <img src={'/studies/' + shot.art + '.webp'} alt="" /><strong>{shot.name}</strong>
      </a>)}
    </div>
  </main></>
}
