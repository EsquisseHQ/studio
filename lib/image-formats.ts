import type { CatalogEntry } from './catalog'

export const formats = ['Auto', '1:1', '16:9', '9:16', '4:3', '3:4', '5:4', '9:8', '4:5'] as const
export type Format = typeof formats[number]
export type ImageModelId = Extract<CatalogEntry, { medium: 'image' }>['id']
type Dimensions = readonly [width: number, height: number]
type FormatMap = Partial<Record<Format, Dimensions | 'reference'>>

const flux = {
  '1:1': [1024, 1024], '16:9': [1024, 576], '9:16': [576, 1024],
  '4:3': [1024, 768], '3:4': [768, 1024], '5:4': [1280, 1024],
  '9:8': [1152, 1024], '4:5': [1024, 1280]
} as const satisfies FormatMap

const imageFormats: Record<ImageModelId, FormatMap> = {
  flux,
  demo: { ...flux, '16:9': [1280, 720], '9:16': [720, 1280], Auto: 'reference' }
}

export function formatSize(model: ImageModelId, format: Format) {
  return imageFormats[model][format]
}
