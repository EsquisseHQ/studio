import { displayReceipt, type Receipt } from '../../lib/types'

export const historyPrefix = 'esquisse.gallery.v1.'

export function readGuestRenders(): Receipt[] {
  const items: Receipt[] = []
  for (const key of Object.keys(localStorage)) {
    if (!key.startsWith(historyPrefix)) continue
    try {
      const r = JSON.parse(localStorage.getItem(key) || 'null')
      if (r?.id && r.quote && typeof r.prompt === 'string' && typeof r.createdAt === 'string') items.push(displayReceipt(r))
    } catch { continue }
  }
  return items
}
