import type { StudioModelId } from '../../../lib/studio-image-models'

export type Layer = {
  id:string; name:string; data:Blob; hidden?:boolean; replace?:boolean
  x:number; y:number; opacity:number; prompt?:string
  unmasked?:Blob
  textStyle?:{level:number; color:string; position:{x:number;y:number};content?:string}
}
export type Selection={points:{x:number;y:number}[],kind:'select'|'lasso'|'ellipse'}
export type Project = {
  references?:(import('../reference-library').LibraryImage & {sourceId?:string})[]
  region?:Selection
  id:string; name:string; modified:number; layers:Layer[]; favorite:boolean
  model:StudioModelId; prompt:string; thumbnail:Blob; pending?:string
}
export const layer=(data:Blob,name:string,replace=false):Layer=>({
  id:crypto.randomUUID(),data,name,replace,x:0,y:0,opacity:1,
})

export async function projects(owner:string|null, change?:Project|string):Promise<Project[]> {
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{
    const req=indexedDB.open('esquisse.layers.'+(owner??'guest'),1)
    req.onupgradeneeded=()=>req.result.createObjectStore('projects',{keyPath:'id'})
    req.onsuccess=()=>resolve(req.result)
    req.onerror=()=>reject(req.error)
  })
  try {
    return await new Promise<Project[]>((resolve,reject)=>{
      const tx=db.transaction('projects',change?'readwrite':'readonly')
      const store=tx.objectStore('projects')
      if(typeof change==='string')store.delete(change)
      else if(change)store.put(change)
      const list=change?undefined:store.getAll()
      tx.oncomplete=()=>resolve((list?.result??[]).sort((a,b)=>b.modified-a.modified))
      tx.onabort=()=>reject(tx.error)
    })
  } finally {db.close()}
}

export function asBlob(canvas:HTMLCanvasElement,type='image/png') {
  return new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Could not export image.')),type,.9))
}
export function surface(w:number,h:number) {
  const canvas=document.createElement('canvas')
  canvas.width=Math.max(1,Math.round(w))
  canvas.height=Math.max(1,Math.round(h))
  return canvas
}
export async function openImage(blob:Blob) {
  const url=URL.createObjectURL(blob)
  const img=new Image()
  img.src=url
  try {await img.decode();return img} finally {URL.revokeObjectURL(url)}
}
export async function thumbnail(image:HTMLImageElement|HTMLCanvasElement) {
  const ratio=Math.min(1,420/Math.max(image.width,image.height))
  const c=surface(image.width*ratio,image.height*ratio)
  c.getContext('2d')!.drawImage(image,0,0,c.width,c.height)
  return asBlob(c,'image/webp')
}
export async function createProject(blob:Blob,name:string,model:StudioModelId):Promise<Project> {
  if(!['image/png','image/jpeg','image/webp'].includes(blob.type))throw new Error('Unsupported file')
  const image=await openImage(blob)
  return {id:crypto.randomUUID(),name,model,modified:Date.now(),favorite:false,prompt:'',
    layers:[layer(blob,'Base')],thumbnail:await thumbnail(image)}
}
export async function projectImage({layers}:Project){
  const images=new Map<Blob,HTMLImageElement>()
  for(const row of layers)if(!row.hidden||row===layers[0])images.set(row.data,await openImage(row.data))
  return asBlob(composite(layers,images))
}
export function composite(layers:Layer[],images:Map<Blob,HTMLImageElement|HTMLCanvasElement>) {
  const base=images.get(layers[0].data)!
  const ratio=Math.min(1,4096/Math.max(base.width,base.height))
  let canvas=surface(base.width*ratio,base.height*ratio)
  for(const entry of layers){
    if(entry.hidden)continue
    const img=images.get(entry.data)!
    if(entry.replace)canvas=surface(img.width,img.height)
    const ctx=canvas.getContext('2d')!
    ctx.globalAlpha=entry.opacity
    ctx.drawImage(img,entry.x*canvas.width,entry.y*canvas.height,canvas.width,canvas.height)
  }
  return canvas
}
