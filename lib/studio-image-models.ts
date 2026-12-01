import type { ImageModelId } from './image-formats'
import { falIds, falModels } from './fal-models'
import { isNanoRoute } from './nano-routes'

export const studioImageModels = [
  ...falIds.map(id => ({id, name:falModels[id].name, description:falModels[id].description})),
  {id: 'demo', name: 'Esquisse Demo', description: 'Free simulator for lighting and framing.'},
  {id: 'flux', name: 'FLUX 1.1 [pro]', description: 'Generate images from a text prompt.'},
  {id: 'nano-banana-pro', name: 'Nano Banana Pro', description: 'Create images or edit them with visual references.'}
] as const

export type StudioModelId = typeof studioImageModels[number]['id']
export function studioModelId(route: ImageModelId): StudioModelId {
  return isNanoRoute(route) ? 'nano-banana-pro' : route
}
