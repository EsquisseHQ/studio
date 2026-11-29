export const imageTools = [
  { id: 'upscale', name: 'Upscale', hint: 'Resize with smooth interpolation.' },
  { id: 'inpaint', name: 'Inpaint', hint: 'Pick a clean source, then brush over an area to clone it.' },
  { id: 'moodboard', name: 'Moodboard', hint: 'Arrange reference images on a shared board.' },
  { id: 'mangaka', name: 'Comic Maker', hint: 'Turn a photo into a black-and-white halftone.' },
  { id: 'relight', name: 'Relight', hint: 'Position a soft light on your image.' },
  { id: 'face-swap', name: 'Face Swap', hint: 'Place a cropped face photo over the original.' },
  { id: 'canvas', name: 'Canvas', hint: 'Draw directly on your image.' }
] as const

export type ImageTool = typeof imageTools[number]['id']
