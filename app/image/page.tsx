import Studio from './creator'
import { preferredNanoRoute } from '../../lib/nano-provider'

export const dynamic = 'force-dynamic'

export default function ImagePage() {
  return <Studio nanoRoute={preferredNanoRoute()} fluxAvailable={Boolean(process.env.BFL_API_KEY && !process.env.ESQUISSE_PUBLIC_ORIGIN)} />
}
