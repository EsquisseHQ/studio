import Studio from './creator'

export const dynamic = 'force-dynamic'

export default function ImagePage() {
  return <Studio fluxAvailable={Boolean(process.env.BFL_API_KEY && !process.env.ESQUISSE_PUBLIC_ORIGIN)} />
}
