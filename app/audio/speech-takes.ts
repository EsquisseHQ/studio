import { voiceById } from '../../lib/speech-catalog'
import { speechDefaults, type SpeechSettings } from '../../lib/speech'
import type {Settings} from '../../lib/video-edit'

import type {DubModel,Mix,Track} from '../../lib/audio-studio'
import type {MusicDraft} from '../../lib/music'

export type AudioMode='speech'|'voice'|'translate'|'sfx'
export const modeNames={speech:'Text to Speech',voice:'Voice Change',translate:'Translate',sfx:'SFX'}
export type SoundJob={mode:'sfx';text:string;duration?:number;loop?:boolean;file?:File;effects?:number;music?:number;mix?:Mix}
export type AudioJob={mode:'translate'|'voice';params:Settings;file:File;reference?:File;lipSync?:boolean;dubModel?:DubModel}|SoundJob

export type Take = {
  music?:MusicDraft
  job?:AudioJob;tracks?:Track[]
  id:string;script:string;settings:SpeechSettings & {voice?:string};notes:string;references:File[]
  peaks:number[];duration:number;date?:string;audio?:Blob;src?:string;liked?:boolean;downloaded?:boolean
}
const previewMeasurements = [{"id":"CwhRBWXzGAHq8TQ4Fs17","duration":3.87,"peaks":[0,44,85,96,93,38,43,91,100,99,69,7,10,64,54,59,56,36,18,6,15,82,72,53,21,37,32,19,41,33,38,61,56,65,46,79,76,12,60,50,41,11,52,46,26,44,42,45,25,11,16,40,36,33,32,7,1,10,14,71,66,35,31,22,56,58,45,40,12,19,32,52,34,4,36,37,30,24,23,37,52,57,49,45,40,29,24,19,7,1,0,0,0,0,0,0]},{"id":"EXAVITQu4vr4xnSDxMaL","duration":2.51,"peaks":[21,32,51,79,85,64,44,36,56,66,77,85,100,100,98,93,59,15,1,0,8,10,51,63,65,19,11,13,7,56,63,84,93,93,88,74,42,1,7,11,6,6,7,50,54,10,10,7,4,1,8,50,26,19,47,69,87,81,67,44,41,15,39,56,69,65,63,51,13,51,56,55,52,53,66,57,56,48,46,39,31,22,16,13,14,10,0,0,0,0,0,0,0,0,0,0]},{"id":"Xb7hH8MSUJpSbSDYk0k2","duration":3.5,"peaks":[0,0,12,62,64,30,9,1,1,3,10,66,43,16,3,1,1,15,50,41,23,1,2,51,70,42,27,18,14,3,4,4,3,1,0,0,0,0,3,4,72,100,82,67,17,17,18,17,17,35,28,14,37,36,34,18,18,56,57,53,38,22,11,9,19,55,39,41,28,3,4,15,35,22,20,18,48,57,45,33,21,11,4,4,5,5,2,0,0,0,0,0,0,0,0,0]}]
export const samples:Take[] = previewMeasurements.map(({id,...waveform}) => {
  const voice = voiceById(id)!
  return {...waveform,id:'preview-'+id,script:voice.detail,notes:'',references:[],settings:{...speechDefaults,model:'eleven-v4',voiceIds:[id],sampleRate:44100},src:voice.preview}
})

type Library = 'speech'|'music'
async function database(owner:string | null,library:Library):Promise<IDBDatabase> {
  return new Promise((resolve,reject) => {
    const request = indexedDB.open('esquisse-'+library+(owner?'.'+owner:''),1)
    request.onupgradeneeded = () => request.result.createObjectStore('takes',{keyPath:'id'})
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}
export async function savedTakes(owner:string | null,library:Library='speech'):Promise<Take[]> {
  const db = await database(owner,library)
  try { return await new Promise<Take[]>((resolve,reject) => {
    const request = db.transaction('takes').objectStore('takes').getAll()
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  }) } finally { db.close() }
}
export async function saveTake(take:Take,owner:string | null) {
  const db = await database(owner,take.music?'music':'speech')
  try { await new Promise<void>((resolve,reject) => {
    const tx = db.transaction('takes','readwrite')
    tx.objectStore('takes').put(take)
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error)
  }) } finally { db.close() }
}
export async function measureAudio(audio:Blob) {
  const context = new AudioContext()
  try {
    const buffer = await context.decodeAudioData(await audio.arrayBuffer())
    const data = buffer.getChannelData(0)
    const peaks = Array.from({length:96},(_,i) => {
      let peak = 0
      const end = Math.floor((i+1)*data.length/96)
      for (let j=Math.floor(i*data.length/96);j<end;j++) peak=Math.max(peak,Math.abs(data[j]))
      return peak
    })
    const max = Math.max(...peaks,0.001)
    return {duration:buffer.duration,peaks:peaks.map(value => Math.round(value/max*100))}
  } finally { await context.close() }
}
export async function voiceLibrary(owner:string|null,save?:File):Promise<File[]>{
  const request=indexedDB.open('esquisse-voices.'+(owner??'guest'),1)
  request.onupgradeneeded=()=>request.result.createObjectStore('voices',{keyPath:'name'})
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{
    request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)
  })
  try{
    return await new Promise<File[]>((resolve,reject)=>{
      const tx=db.transaction('voices',save?'readwrite':'readonly')
      const store=tx.objectStore('voices')
      if(save)store.put(save)
      const rows=store.getAll()
      tx.oncomplete=()=>resolve(rows.result)
      tx.onabort=()=>reject(tx.error)
    })
  }finally{db.close()}
}
