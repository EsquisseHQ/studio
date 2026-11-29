import type { ImageModelId } from './image-formats'
import type { FileFormat } from './types'

export const qualities = ['Auto', 'Low', 'Medium', 'High', 'Very high', 'Max'] as const
export const resolutions = ['1K', '2K', '4K'] as const
export const backgrounds = ['Auto', 'Opaque', 'Transparent'] as const
export type Resolution = typeof resolutions[number]
export type ImageSettings = {
  quality: typeof qualities[number]; resolution: Resolution
  background: typeof backgrounds[number]; count: number
}
type Capabilities = {
  quality: readonly ImageSettings['quality'][]; resolution: readonly Resolution[]
  background: readonly ImageSettings['background'][]; maxCount: number
}
export const defaults: ImageSettings = { quality: 'Auto', resolution: '1K', background: 'Auto', count: 1 }
export const imageCapabilities: Record<ImageModelId, Capabilities> = {
  demo: { quality: qualities, resolution: resolutions, background: backgrounds, maxCount: 4 },
  flux: { quality: ['Auto'], resolution: ['1K'], background: ['Auto'], maxCount: 1 }
}

export function compatibleSettings(model: ImageModelId, file: FileFormat, input: ImageSettings): ImageSettings {
  const caps = imageCapabilities[model]
  const transparentJpeg = file === 'jpeg' && input.background === 'Transparent'
  return {
    quality: caps.quality.includes(input.quality) ? input.quality : defaults.quality,
    resolution: caps.resolution.includes(input.resolution) ? input.resolution : defaults.resolution,
    background: caps.background.includes(input.background) && !transparentJpeg ? input.background : defaults.background,
    count: Number.isInteger(input.count) ? Math.min(caps.maxCount, Math.max(1, input.count)) : 1
  }
}

export function outputSize([w, h]: readonly [number, number], resolution: Resolution): readonly [number, number] {
  if (resolution === '1K') return [w, h]
  const scale = (resolution === '2K' ? 2048 : 3840) / Math.max(w, h)
  return [Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale))]
}
