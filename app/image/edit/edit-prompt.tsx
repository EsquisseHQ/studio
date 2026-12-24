import { Label } from '../../i18n'
import { Money } from '../../display-currency'
import {useEffect,useRef,useState} from 'react'
import {post,closest} from './requests'
import { useStudioProvider } from '../../studio-provider'
import {compatibleSettings,defaults} from '../../../lib/image-settings'
import {maxReferences,money,type Outcome,type Quote} from '../../../lib/types'
import {studioImageModels,type StudioModelId} from '../../../lib/studio-image-models'
import type {NanoRoute} from '../../../lib/nano-routes'
import {regionImage} from './drawing'
import type {Selection} from './projects'
import {importImage,type LibraryImage} from '../reference-library'
import {historyPrefix} from '../render-history'
import {ModelPicker} from '../model-picker'
import {asBlob} from './projects'
import {Icon} from './icons'

type Props={
  model:StudioModelId; nanoRoute:NanoRoute; prompt:string; owner:string|null
  pending?:string; references:LibraryImage[]; region?:Selection
  update:(patch:{model?:StudioModelId,prompt?:string,pending?:string,references?:LibraryImage[]})=>void
  result:(image:Blob,name:string,prompt:string)=>Promise<void>
  canvas:HTMLCanvasElement|null; busy:boolean; lock:(busy:boolean)=>void; add:()=>void
}
type Price=Quote&{missingKey?:boolean,unavailable?:string}
function amount(price:Price){
  if(price.totalCents===null)return 'Variable cost · billed by usage'
  return (price.estimated?'Estimated ':'')+money(price.totalCents,price.currency)
}

export function EditPrompt({model,nanoRoute,prompt,owner,canvas,update,result,busy,lock,add,pending,references,region}:Props) {
  const name=studioImageModels.find(entry=>entry.id===model)!.name
  const provider=useStudioProvider('image',1,{prompt,model:model==='demo'?undefined:name,operation:'image edit'})
  const route=model==='nano-banana-pro'?nanoRoute:model
  const [notice,setNotice]=useState('')
  const [offer,setOffer]=useState<{price:Price,images:string[]}>()
  const confirm=useRef<HTMLDialogElement>(null)
  const running=useRef(false)
  useEffect(()=>{if(offer)confirm.current?.showModal()},[offer])
  const finish=()=>{running.current=false;lock(false)}
  function cancel(){
    setOffer(undefined)
    finish()
  }
  async function submit(price:Price,images:string[]){
    if(provider.preview)return
    setOffer(undefined)
    update({pending:price.id})
    try{
      setNotice('Editing with '+name+'…')
      const outcome=await post<Outcome>('generate',{quoteId:price.id,prompt:prompt.trim(),images})
      await receive(outcome)
    }catch(e){setNotice(e instanceof Error?e.message:'Check edit status before trying again.')}
    finally{finish()}
  }
  async function receive(outcome:Outcome){
    if('state' in outcome){
      if(outcome.state==='failed')update({pending:undefined})
      setNotice(outcome.state==='pending'?'Still processing. Check again shortly.':outcome.message)
      return
    }
    const response=await fetch('/api/studio/image?id='+outcome.id)
    if(!response.ok)throw new Error('Result unavailable. Check again shortly.')
    await result(await response.blob(),outcome.model,outcome.prompt)
    if(!owner)try{localStorage.setItem(historyPrefix+outcome.id,JSON.stringify(outcome))}catch{/* Project retains its own copy. */}
    setNotice(outcome.simulated?'Esquisse Demo · Simulated edit, free':outcome.model+' · Added to layers')
  }
  async function run(){
    if(provider.preview)return
    if(!canvas||busy||pending||running.current||!prompt.trim())return
    running.current=true
    lock(true)
    setNotice('Preparing edit…')
    try{
      const source=region?regionImage(canvas,region):canvas
      const inputs=[await importImage(await asBlob(source),'Canvas'),...references]
      const images=inputs.map(item=>item.data.split(',')[1])
      const price=await post<Price>('quote',{userId:owner,model:route,format:closest(route,source.width/source.height),
        fileFormat:'png',settings:compatibleSettings(route,'png',defaults),references:inputs.map(({id,digest,kind,name})=>({id,digest,kind,name}))})
      if(price.modelId!==route||price.references?.length!==inputs.length||
        inputs.some((item,i)=>price.references?.[i].id!==item.id||price.references?.[i].digest!==item.digest))
        throw new Error('Edit quote changed. Try again.')
      if(price.missingKey||price.unavailable)throw new Error(name+' · '+amount(price)+' · '+(price.unavailable||'This connection is unavailable. Try Esquisse Demo.'))
      if(model==='demo'){await submit(price,images);return}
      setNotice('')
      setOffer({price,images})
    }catch(e){setNotice(e instanceof Error?e.message:'Could not prepare this image.');finish()}
  }
  return <div className="ly-prompt">
    {references.length>0&&<div className="ly-refs">
      {references.map((ref,i)=><div key={ref.id} title={ref.name}>
        <img src={ref.data} alt={'Reference '+(i+1)}/>
        <button aria-label={'Remove reference '+(i+1)} disabled={busy||!!pending} onClick={()=>{update({references:references.filter(r=>r!==ref)});setNotice('')}}><Icon name="close"/></button>
      </div>)}
      <small>{references.length}/{maxReferences-1} <Label text="references"/>{(model==='demo'||model==='flux')&&' · Combined with the canvas'}</small>
    </div>}
    <div className="ly-input">
      <button title="Add reference image" aria-label="Add reference image" onClick={add} disabled={busy||!!pending||references.length>=maxReferences-1}><Icon name="plus"/></button>
      <input value={prompt} maxLength={2000} aria-label="Edit prompt" placeholder={region?'Describe how to edit this region…':'Describe how to edit image…'}
        disabled={busy||!!pending} onChange={e=>{update({prompt:e.target.value});setNotice('')}}
        onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing)void run()}}/>
    </div>
    {provider.picker({busy:busy||!!pending,price:model==='demo'?'Free demo':'Review edit'})}
    <div className="ly-model">
      <ModelPicker value={model} disabled={busy||!!pending} onChange={model=>{update({model});setNotice('')}}/>
      {provider.preview ? provider.simulate('ly-primary') : pending&&!busy?<button className="ly-primary" onClick={async()=>{
        lock(true)
        try{await receive(await post<Outcome>('status',{quoteId:pending}))}
        catch{setNotice('Could not check the edit. Try again.')}finally{finish()}
      }}><Label text="Check status"/></button>:
        <button className="ly-primary" onClick={()=>void run()} disabled={!canvas||!prompt.trim()||busy}>
          <Icon name="enhance"/>{model==='demo'?'Edit · Free':'Review edit'}
        </button>}
    </div>
    {notice&&<p role="status">{notice}</p>}
    {pending&&!busy&&<button onClick={()=>{
      if(window.confirm('Stop tracking this edit? This does not cancel the provider request or any charges.')){
        update({pending:undefined});setNotice('')
      }
    }}><Label text="Stop tracking"/></button>}
    {offer&&<dialog className="ly-confirm" ref={confirm} onCancel={cancel}>
      <h2>{name}</h2>
      <p>{offer.price.supplier??'BFL'} · {offer.price.format} · {offer.price.settings?.resolution}</p>
      <strong>{offer.price.totalCents===null?amount(offer.price):<Money cents={offer.price.totalCents} source={offer.price.currency} original={amount(offer.price)}/>}</strong>
      <p><Label text="This sends"/> {region?'the selection’s bounding rectangle':'the visible image'}{references.length?' and '+references.length+' reference image(s)':''} <Label text="with your prompt to the provider. Charges may apply."/></p>
      <div><button onClick={cancel}><Label text="Cancel"/></button><button className="ly-primary" onClick={()=>void submit(offer.price,offer.images)}><Label text="Confirm edit"/></button></div>
    </dialog>}
  </div>
}
