// The three public image models share the local renderer. Prices are illustrative.
export const studioImageModels = [
  {id:'esquisse-bloom', name:'Esquisse Bloom', description:'Soft lighting and natural colors.', art:'/studies/portrait.webp', cents:4},
  {id:'esquisse-grain', name:'Esquisse Grain', description:'Cinematic framing and film texture.', art:'/studies/coupe.webp', cents:6},
  {id:'esquisse-ink', name:'Esquisse Ink', description:'Graphic shapes and bold contrasts.', art:'/studies/iris.webp', cents:8}
] as const
export type StudioModelId = typeof studioImageModels[number]['id']
export const defaultImageModel = studioImageModels[0]

export function isStudioImage(id:unknown):id is StudioModelId {
  return studioImageModels.some(model=>model.id===id)
}
export function studioModelId(id:unknown):StudioModelId {
  return isStudioImage(id) ? id : defaultImageModel.id
}
export function imageModel(id:unknown) {
  return studioImageModels.find(model=>model.id===id) ?? defaultImageModel
}
export function sampleCost(id:StudioModelId, resolution:string) {
  return imageModel(id).cents * (resolution==='4K'?4:resolution==='2K'?2:1)
}

// Only the creation workspace can submit live jobs. Other tools use the simulators above.
// Only the supplier name is public. Rebuild after changing this setting.
export const viaToAPIs = process.env.NEXT_PUBLIC_MUSE_SUPPLIER === 'toapis'
export const museSupplier = viaToAPIs ? 'ToAPIs' : 'Meta'
export function museCost(resolution:string, count=1) {
  // Use integer ten-thousandths of a dollar until the final conversion to cents.
  return (viaToAPIs ? resolution==='2K' ? 72 : 48 : 100)*count/100
}
export const museModel = {
  id:'muse-image-2.0', name:'Muse Image 2.0',
  description:viaToAPIs ? 'Meta · ToAPIs · $0.0048–$0.0072 / image' : 'Meta · $0.01 / image',
  art:'/studies/concrete.webp', cents:museCost('1K')
} as const
export const creationModels = [museModel,...studioImageModels] as const
export type CreationModelId = typeof creationModels[number]['id']
export function isCreationModel(id:unknown):id is CreationModelId {
  return id===museModel.id || isStudioImage(id)
}
export function creationModelId(id:unknown):CreationModelId {
  return isCreationModel(id) ? id : defaultImageModel.id
}
