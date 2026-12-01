import type { ReferenceInfo } from '../../lib/types'

export type LibraryImage = ReferenceInfo & { data: string; created: number; origin: 'upload' | 'render' | 'element'; favorite?: boolean }

async function database(userId: string | null): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(userId ? 'esquisse.reference-library.' + userId : 'esquisse.reference-library', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('images', {keyPath:'id'})
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}
export async function loadLibrary(userId: string | null): Promise<LibraryImage[]> {
  const db = await database(userId)
  try {
    return await new Promise<LibraryImage[]>((resolve, reject) => {
      const request = db.transaction('images').objectStore('images').getAll()
      request.onsuccess = () => resolve(request.result.sort((a, b) => b.created - a.created))
      request.onerror = () => reject(request.error)
    })
  } finally { db.close() }
}
export async function saveImages(items: LibraryImage[], userId: string | null) {
  const db = await database(userId)
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction('images', 'readwrite')
      transaction.oncomplete = () => resolve()
      transaction.onabort = () => reject(transaction.error)
      for (const item of items) transaction.objectStore('images').put(item)
    })
  } finally { db.close() }
}

export async function importImage(file: Blob, name: string): Promise<LibraryImage> {
  if (!['image/jpeg','image/png','image/webp'].includes(file.type)) throw new Error('Choose a PNG, JPEG or WebP image.')
  const bitmap = await createImageBitmap(file)
  try {
    const scale = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const data = canvas.toDataURL(file.type === 'image/jpeg' ? 'image/jpeg' : 'image/webp', .88)
    const bytes = Uint8Array.from(atob(data.split(',')[1]), c => c.charCodeAt(0))
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
    return {id:crypto.randomUUID(), name:name.trim().slice(0,100) || 'Reference', kind:'Image', origin:'upload', created:Date.now(),
      data, digest:Array.from(hash, b => b.toString(16).padStart(2,'0')).join('')}
  } finally { bitmap.close() }
}
