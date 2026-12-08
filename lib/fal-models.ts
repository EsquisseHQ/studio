export const falModels = {
  'seedream-5.5': {name:'Seedream 5.5', path:'bytedance/seedream/v5.5', family:'seedream', description:'Create or edit images with optional transparent backgrounds.'},
  'gpt-image-2.6-sunburst': {name:'GPT Image 2.6 Sunburst', path:'openai/gpt-image-2.6/sunburst', family:'gpt', description:'Precise image generation and reference-guided edits.'},
  'gpt-image-2.6-flare': {name:'GPT Image 2.6 Flare', path:'openai/gpt-image-2.6/flare', family:'gpt', description:'Fast generation and editing with adjustable detail.'},
  'nano-banana-2.1': {name:'Nano Banana 2.1', path:'google/nano-banana-2.1', family:'banana', description:'Generate images and refine references up to 4K.'},
  'nano-banana-2': {name:'Nano Banana 2', path:'fal-ai/nano-banana-2', family:'banana', description:'Generate and edit images from 0.5K to 4K.'},
  'nano-banana-2-lite': {name:'Nano Banana 2 Lite', path:'google/nano-banana-2-lite', family:'banana', description:'Quick image generation and edits at 1K.'},
  'nano-banana': {name:'Nano Banana', path:'fal-ai/nano-banana', family:'banana', description:'Original image generation and reference editing model.'},
  'gpt-image-2.5-sunburst': {name:'GPT Image 2.5 Sunburst', path:'openai/gpt-image-2.5/sunburst', family:'gpt', description:'Precise rendering and reference-guided edits.'},
  'gpt-image-2.5-flare': {name:'GPT Image 2.5 Flare', path:'openai/gpt-image-2.5/flare', family:'gpt', description:'Fast image generation and editing.'},
} as const
export type FalModelId = keyof typeof falModels
export const falIds = Object.keys(falModels) as FalModelId[]
export function isFalModel(id: unknown): id is FalModelId {
  return typeof id === 'string' && Object.hasOwn(falModels, id)
}

export function falEndpoint(id: FalModelId, edit: boolean) {
  if (id === 'nano-banana-2-lite' && edit) return 'google/nano-banana-lite/edit'
  const model = falModels[id]
  return model.path + (edit ? '/edit' : model.family === 'banana' ? '' : '/text-to-image')
}

// Keep custom raster sizes within each endpoint's pixel budget, on a 16px grid.
export function falDimensions(ratio: string, resolution: string) {
  const [w,h] = ratio.split(':').map(Number)
  const area = resolution === '4K' ? 3840 * 2160 : (1024 * parseFloat(resolution)) ** 2
  const scale = Math.min(Math.sqrt(area / (w*h)), 3840 / Math.max(w,h))
  return {width: Math.floor(w*scale/16)*16, height: Math.floor(h*scale/16)*16}
}

// USD cents for one image. Token-metered endpoints have no fixed quote.
export function falPrice(id: FalModelId, resolution: string, ratio: string, references = 0): number | null {
  if (id === 'nano-banana') return 3.98
  if (id === 'nano-banana-2')
    return resolution === '4K' ? 16 : resolution === '2K' ? 12 : resolution === '0.5K' ? 6 : 8
  if (id === 'seedream-5.5') {
    const {width,height} = falDimensions(ratio,resolution)
    const pixels = width * height
    const outputCents = pixels <= 2_601_123 ? 3 : pixels <= 4_624_220 ? 5.25 : 11.85
    return outputCents + 1.2 * references
  }
  return null
}
