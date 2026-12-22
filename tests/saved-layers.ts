import { expect, type Page } from '@playwright/test'
import type { Project } from '../app/image/edit/projects'

// Canvas pixels update before PNG encoding and the queued IndexedDB write finish.
export async function expectSavedLayers(page:Page,count:number,masked=false) {
  await expect.poll(()=>page.evaluate(()=>new Promise((resolve,reject)=>{
    const request=indexedDB.open('esquisse.layers.guest')
    request.onerror=()=>reject(request.error)
    request.onsuccess=()=>{
      const db=request.result
      try {
        const id=new URL(location.href).searchParams.get('project')
        if(!id || !db.objectStoreNames.contains('projects'))return resolve(null)
        const read=db.transaction('projects').objectStore('projects').get(id)
        read.onerror=()=>reject(read.error)
        read.onsuccess=()=>{
          const project:Project|undefined=read.result
          resolve({count:project?.layers.length,masked:!!project?.layers.at(-1)?.unmasked})
        }
      } finally {db.close()}
    }
  }))).toEqual({count,masked})
}
