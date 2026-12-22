export const imageTools = [
  { id: 'upscale', name: 'Upscale', hint: 'Enlarge an image or video, compare and export locally.' },
  { id: 'inpaint', name: 'Inpaint', hint: 'Open Edit Image and brush over an area.' },
  { id: 'moodboard', name: 'Moodboard', hint: 'Arrange reference images on a shared board.' },
  { id: 'mangaka', name: 'Comic Maker', hint: 'Turn a photo into a black-and-white halftone.' },
  { id: 'relight', name: 'Relight', hint: 'Position a soft light on your image.' },
  { id: 'face-swap', name: 'Face Swap', hint: 'Swap a face or a full character using two images.' },
  { id: 'canvas', name: 'Canvas', hint: 'Connect prompts, images and video on an infinite board.' }
] as const

export type ImageTool = typeof imageTools[number]['id']

// Preserve older Layers projects and direct links while these shortcuts are hidden.
export const imageFeatures = imageTools.filter(t=>!['relight','moodboard','mangaka'].includes(t.id))

export function imageToolUrl(id:ImageTool){
  if(id==='face-swap')return '/image/face-swap'
  if(id==='inpaint')return '/image/edit'
  if(id==='canvas')return '/canvas'
  return id==='upscale'?'/upscale':'/image/edit?tool='+id
}
