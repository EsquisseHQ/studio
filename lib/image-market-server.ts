import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { localMarket, schema, type ImageMarket } from './image-market'

export async function loadImageMarket():Promise<ImageMarket> {
  if (process.env.ESQUISSE_IMAGE_PRICE_FEED !== 'github') {
    try {
      return schema.parse(JSON.parse(await readFile(join(process.cwd(),'lib/image-market-snapshot.json'),'utf8')))
    } catch {
      return localMarket
    }
  }
  try {
    const response = await fetch('https://raw.githubusercontent.com/EsquisseHQ/esquisse/image-prices/lib/image-market-snapshot.json',
      {next:{revalidate:300},signal:AbortSignal.timeout(3500)})
    if (response.ok) return schema.parse(await response.json())
  } catch {
    // The local snapshot undergoes the same freshness checks.
  }
  return localMarket
}
