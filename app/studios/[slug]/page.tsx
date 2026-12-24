import { Label } from '../../i18n'
import { notFound } from 'next/navigation'
import { studios } from '../../../lib/studios'
import { Navigation } from '../../navigation'

export default async function StudioPage({params}: {params: Promise<{slug:string}>}) {
  const {slug} = await params
  const studio = studios.find(entry => entry.slug === slug)
  if (!studio) notFound()
  return <><Navigation /><main className="workspace directory">
    <div className="page-head"><h1>{studio.name}</h1>
      <a href="/studios" className="quiet-link"><Label text="All studios"/></a>
    </div>
    <p className="mcp-status"><Label text="Planned"/></p>
    <p className="pricing-intro mcp-detail">{studio.detail}</p>
  </main></>
}
