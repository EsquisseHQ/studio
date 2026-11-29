import sharp from 'sharp'
import path from 'node:path'
import { createHash } from 'node:crypto'
import type { FileFormat } from './types'
import type { ImageSettings } from './image-settings'

// Silhouette of the bottle in public/atelier.webp, traced in image coordinates.
const bottle = 'M205 164 Q207 159 239 159 Q269 159 273 164 L273 206 Q304 206 308 215 Q310 223 308 319 Q309 330 300 333 Q272 341 186 336 Q172 334 170 325 L169 222 Q168 208 184 208 L205 206 Z'

export async function demoSource(reference: Buffer | undefined, transparent: boolean) {
  if (reference) return reference
  const source = path.join(process.cwd(), 'public', 'atelier.webp')
  if (!transparent) return source
  const {width, height} = await sharp(source).metadata()
  const mask = Buffer.from(`<svg width="${width}" height="${height}" viewBox="0 0 480 480"><path fill="white" d="${bottle}"/></svg>`)
  return sharp(source).ensureAlpha().composite([{input:mask, blend:'dest-in'}]).png().toBuffer()
}

const detail = {
  Low: {blur:1.5, quality:58}, Medium: {blur:0.8, quality:73}, High: {blur:0, quality:85},
  'Very high': {blur:0, quality:93}, Max: {blur:0, quality:100}
}

export async function renderDemo(source: string | Buffer, width: number, height: number, settings: ImageSettings,
  file: FileFormat, prompt: string, index: number, hasReference: boolean) {
  const seed = createHash('sha256').update(index ? prompt + '\n' + index : prompt).digest()
  const quality = settings.quality === 'Auto' ? (settings.resolution === '1K' ? 'High' : 'Very high') : settings.quality
  const preset = detail[quality]
  const clear = settings.background === 'Transparent'
  // For imported art a clear canvas preserves its alpha and frames the entire reference.
  const inset = clear && hasReference ? Math.floor(Math.min(width, height) * 0.04) : 0
  let pipeline = sharp(source).resize(width - inset * 2, height - inset * 2, {
    fit: clear ? 'contain' : 'cover', background: '#00000000'
  }).modulate({brightness:0.87 + seed[0] / 900, saturation:0.65 + seed[1] / 380})
  if (inset) pipeline = pipeline.extend({top:inset, bottom:inset, left:inset, right:inset, background:'#00000000'})
  if (settings.background === 'Opaque' || file === 'jpeg') pipeline = pipeline.flatten({background:'#fff'})
  if (preset.blur) pipeline = pipeline.blur(preset.blur)
  if (quality === 'Very high' || quality === 'Max') pipeline = pipeline.sharpen({sigma:quality === 'Max' ? 1.1 : 0.6})
  if (file === 'png') return pipeline.png().toBuffer()
  if (file === 'jpeg') return pipeline.jpeg({quality:preset.quality}).toBuffer()
  return pipeline.webp({quality:preset.quality}).toBuffer()
}
