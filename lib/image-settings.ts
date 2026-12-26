import type { ImageModelId } from './image-formats'
import { isNanoRoute, type NanoRoute } from './nano-routes'
import type { FileFormat } from './types'

export const qualities = ['Auto', 'Low', 'Medium', 'High', 'Very high', 'Max'] as const
export const resolutions = ['1K', '2K', '4K'] as const
export const studioResolutions = ['0.5K', '1K', '1.5K', '2K', '4K'] as const
export const backgrounds = ['Auto', 'Opaque', 'Transparent'] as const
export const effortLevels = ['Low','Medium','High'] as const
export type Resolution = typeof studioResolutions[number]
export type ImageSettings = {
  quality: typeof qualities[number]; resolution: Resolution
  background: typeof backgrounds[number]; count: number
  effort?: typeof effortLevels[number]
}
type Capabilities = {
  quality: readonly ImageSettings['quality'][]; resolution: readonly Resolution[]
  background: readonly ImageSettings['background'][]; maxCount: number
}
export const defaults: ImageSettings = { quality: 'Auto', resolution: '1K', background: 'Auto', count: 1 }
const bananaCaps: Capabilities = {quality:['Auto'], resolution:resolutions, background:['Auto'], maxCount:4}
const gptCaps: Capabilities = {quality:qualities, resolution:resolutions, background:backgrounds, maxCount:4}
export const imageCapabilities: Record<Exclude<ImageModelId,NanoRoute> | 'nano-banana-pro', Capabilities> = {
  'muse-image-2.0':{...bananaCaps,resolution:['1K','2K']},
  'esquisse-bloom':gptCaps, 'esquisse-grain':gptCaps, 'esquisse-ink':gptCaps,
  'seedream-5.5': {...bananaCaps, resolution:['1K','1.5K','2K'], background:backgrounds},
  'nano-banana-2.1': bananaCaps,
  'nano-banana-2': {...bananaCaps, resolution:['0.5K', ...resolutions]},
  'nano-banana-2-lite': {...bananaCaps, resolution:['1K']},
  'nano-banana': {...bananaCaps, resolution:['1K']},
  'gpt-image-2.6-flare': gptCaps, 'gpt-image-2.6-sunburst': gptCaps,
  'gpt-image-2.5-flare': gptCaps, 'gpt-image-2.5-sunburst': gptCaps,
  'nano-banana-pro': {quality: ['Auto'], resolution: resolutions, background: ['Auto'], maxCount: 1},
  demo: { quality: qualities, resolution: resolutions, background: backgrounds, maxCount: 4 },
  flux: { quality: ['Auto'], resolution: ['1K'], background: ['Auto'], maxCount: 1 }
}

export function compatibleSettings(model: ImageModelId, file: FileFormat, input: ImageSettings): ImageSettings {
  const caps = imageCapabilities[isNanoRoute(model)?'nano-banana-pro':model]
  const transparentJpeg = file === 'jpeg' && input.background === 'Transparent'
  return {
    ...(model.startsWith('gpt-image-2.6-') ? {effort: input.effort && effortLevels.includes(input.effort) ? input.effort : 'High' as const} : {}),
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
