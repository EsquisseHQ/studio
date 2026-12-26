import type { Format } from './image-formats'
import type { ImageSettings } from './image-settings'
export { formats, type Format } from './image-formats'
export const fileFormats = ['png', 'jpeg', 'webp'] as const
export type FileFormat = typeof fileFormats[number]
export const elementKinds = ['Character', 'Location', 'Prop'] as const
export type ElementKind = typeof elementKinds[number]
export const maxReferences = 4
export type ReferenceInfo = { id: string; name: string; kind: ElementKind | 'Image'; digest: string }
export const examplePrompt = 'An amber perfume bottle on travertine. Late afternoon light shines through the glass.'
export type Quote = {
  wallet?: import('./studio-wallet').WalletMode
  api?: boolean
  modelId?: import('./image-formats').ImageModelId
  supplier?: string
  estimated?: boolean
  settings?: ImageSettings
  id: string; format: Format; rate: string; currency: 'EUR' | 'USD'; providerCents: number | null;
  studioCents: number; taxCents: number; totalCents: number | null; expiresAt: string; fileFormat?: FileFormat; references?: ReferenceInfo[]
}
export type Receipt = {
  variations?: Receipt[]
  id: string; quote: Quote; prompt: string; model: string; simulated: boolean;
  providerRequestId?: string;
  billing?: { providerPayer: 'Esquisse' | 'BFL account holder' | 'Supplier account holder'; providerQuotedCents: number | null; studioCollectedCents: number };
  chargedCents: number; createdAt: string; width: number; height: number
}
// Older receipts stored the French display name. Preserve the original prompt and quote.
export function displayReceipt(receipt: Receipt): Receipt {
  return receipt.model === 'Esquisse Démo' ? { ...receipt, model: 'Esquisse Demo' } : receipt
}

export type AttemptStatus = { state: 'pending' | 'review' | 'failed'; message: string; id: string }
export type Outcome = Receipt | AttemptStatus
export const fluxRate = 'bfl-flux-pro-1.1-usd-2026-11-27'
export const money = (cents: number, currency: Quote['currency'] = 'EUR') =>
  (cents / 100).toLocaleString('en-US', { style: 'currency', currency, maximumFractionDigits: 4 })
