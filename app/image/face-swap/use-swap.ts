import {useEffect,useRef,useState} from 'react'
import {compatibleSettings,defaults} from '../../../lib/image-settings'
import type {NanoRoute} from '../../../lib/nano-routes'
import {isFalModel,type FalModelId} from '../../../lib/fal-models'
import type {StudioModelId} from '../../../lib/studio-image-models'
import type {Outcome,Quote} from '../../../lib/types'
import {closest,post} from '../edit/requests'
import type {LibraryImage} from '../reference-library'
import {historyPrefix} from '../render-history'

export type Photo=LibraryImage&{ratio:number}
export type Pair={target?:Photo,source?:Photo}
type Price=Quote&{missingKey?:boolean,unavailable?:string}
type SwapModel=FalModelId|'nano-banana-pro'

// These routes receive the target and identity as separate images.
export function supportsSwap(id:unknown):id is SwapModel{
  return id==='nano-banana-pro'||isFalModel(id)
}

const facePrompt='Edit the first image (Target picture). Replace only the main subject’s facial identity with the identity in the second image (Face). Keep the original expression, gaze, head angle, hair, body, outfit, background, framing and lighting of the first image. Blend edges and skin texture naturally. Return a single photograph without text or borders.'
const characterPrompt='Use the second image (Scene) as the base. Replace its main subject with the character in the first image (Character), including their face, hair, proportions and clothing. Match the pose, perspective, scale, lighting, shadows and composition of the scene. Keep other people and the background unchanged. Return a single image without text or borders.'

export function useSwap(owner:string|null,nanoRoute:NanoRoute,character:boolean,{target,source}:Pair){
  const prefix='esquisse.swap.'+(owner??'guest')
  const key=prefix+(character?'.character':'.face')
  const [pending,setPending]=useState<string|null>(()=>{try{return localStorage.getItem(key)}catch{return null}})
  const [model,setModel]=useState<SwapModel>(()=>{
    try{
      const saved=localStorage.getItem((pending?key:prefix)+'.model')
      if(supportsSwap(saved))return saved
    }catch{/* Storage is optional. */}
    return 'nano-banana-pro'
  })
  const route=model==='nano-banana-pro'?nanoRoute:model
  const [busy,setBusy]=useState(false)
  const [price,setPrice]=useState<Price>()
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  const [result,setResult]=useState('')
  const [refresh,setRefresh]=useState(0)
  const running=useRef(false)
  const inputs=character?[source,target]:[target,source]
  const retry=()=>setRefresh(n=>n+1)
  function chooseModel(next:StudioModelId){
    if(!supportsSwap(next)||next===model||running.current||pending||result)return
    setPrice(undefined)
    setError('')
    setNotice('')
    setModel(next)
    try{localStorage.setItem(prefix+'.model',next)}catch{/* Keep the in-memory selection. */}
  }
  useEffect(()=>{
    if(!target||!source||pending||result)return
    let live=true
    let timer:number
    setPrice(undefined)
    setError('')
    const photos=character?[source,target]:[target,source]
    const names=character?['Character','Scene']:['Target picture','Face']
    const references=photos.map(({id,digest,kind},i)=>({id,digest,kind,name:names[i]}))
    post<Price>('quote',{userId:owner,model:route,format:closest(route,target.ratio),fileFormat:'png',
      settings:compatibleSettings(route,'png',defaults),references}).then(quote=>{
      if(!live)return
      const remaining=Date.parse(quote.expiresAt)-Date.now()
      if(!(remaining>0)||quote.modelId!==route||quote.references?.length!==2||
        references.some((r,i)=>r.id!==quote.references?.[i]?.id||r.digest!==quote.references?.[i]?.digest))
        throw Error('Invalid quote. Request a new price.')
      setPrice(quote)
      timer=window.setTimeout(retry,remaining)
    }).catch(e=>{if(live)setError(e.message)})
    return ()=>{live=false;clearTimeout(timer)}
  },[owner,route,target,source,character,pending,refresh,result])

  function track(id:string|null){
    setPending(id)
    try{
      if(id){
        localStorage.setItem(key,id)
        localStorage.setItem(key+'.model',model)
      }else{
        localStorage.removeItem(key)
        localStorage.removeItem(key+'.model')
      }
    }catch{/* Tracking still works in this tab. */}
  }
  async function run(accepted?:Price){
    if(running.current)return
    if(accepted&&(accepted!==price||accepted.modelId!==route||accepted.missingKey||accepted.unavailable||pending||!target||!source))return
    const id=accepted?.id??pending
    if(!id)return
    if(accepted&&Date.parse(accepted.expiresAt)<=Date.now()){retry();return}
    running.current=true
    setBusy(true)
    setNotice('')
    track(id)
    try{
      const outcome=accepted?await post<Outcome>('generate',{quoteId:id,prompt:character?characterPrompt:facePrompt,
        images:inputs.map(photo=>photo!.data.split(',')[1])}):await post<Outcome>('status',{quoteId:id})
      if('state' in outcome){
        setNotice(outcome.message)
        if(outcome.state==='failed')track(null)
        return
      }
      if(!owner)try{localStorage.setItem(historyPrefix+outcome.id,JSON.stringify(outcome))}catch{/* Download remains available. */}
      setResult('/api/studio/image?id='+encodeURIComponent(outcome.id))
      track(null)
    }catch(e){setNotice(e instanceof Error?e.message:'Check the status before trying again.')}
    finally{running.current=false;setBusy(false)}
  }
  return {model,chooseModel,price,pending,busy,notice,error,result,run,retry,reset:()=>{
    track(null);setResult('');setNotice('');setPrice(undefined);retry()
  }}
}
