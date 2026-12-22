import type {Settings} from '../../lib/video-edit'
export type MediaType = 'image' | 'video' | 'audio'
export type StoredMedia = {id:string; name:string; date:string; type:MediaType; blob:Blob; enhanced?:boolean
  motion?:{mode:'transfer'|'swap';prompt:string;target:string}
  videoEdit?:{tool:string;engine:string;description:string;source?:string;settings?:Settings;references?:File[];effect?:string;hasLocation?:boolean}}

async function mediaDb(owner:string | null):Promise<IDBDatabase> {
  return new Promise((resolve,reject) => {
    const request = indexedDB.open('esquisse.media.' + (owner ?? 'guest'),1)
    request.onupgradeneeded = () => request.result.createObjectStore('files',{keyPath:'id'})
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}
export async function storeMedia(owner:string | null, files:StoredMedia[]) {
  const db = await mediaDb(owner)
  try {
    await new Promise<void>((resolve,reject) => {
      const tx = db.transaction('files','readwrite')
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error)
      for (const file of files) tx.objectStore('files').put(file)
    })
  } finally { db.close() }
}
export async function storedMedia(owner:string | null):Promise<StoredMedia[]> {
  const db = await mediaDb(owner)
  try {
    return await new Promise<StoredMedia[]>((resolve,reject) => {
      const request = db.transaction('files').objectStore('files').getAll()
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  } finally { db.close() }
}
