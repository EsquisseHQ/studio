'use client'
import { useCopy } from '../../i18n'

import { Money } from '../../display-currency'
import {useEffect,useRef,useState} from 'react'
import {usePathname,useRouter} from 'next/navigation'
import {authClient} from '../../../lib/auth-client'
import type {NanoRoute} from '../../../lib/nano-routes'
import {studioImageModels} from '../../../lib/studio-image-models'
import {money} from '../../../lib/types'
import {useAppearance} from '../../appearance-settings'
import {useLanguage} from '../../language'
import {storeMedia} from '../../assets/media-store'
import {importImage} from '../reference-library'
import {AssetPicker} from '../edit/asset-picker'
import {createProject,projectImage,projects} from '../edit/projects'
import {Icon} from '../edit/icons'
import {ModelPicker} from '../model-picker'
import {supportsSwap,useSwap,type Pair} from './use-swap'

type Slot=keyof Pair
type Props={route:NanoRoute,owner:string|null,character:boolean,pair:Pair,change:(pair:Pair)=>void}

export function Swap({route}:{route:NanoRoute}){
  const ui=useCopy()
  useAppearance()
  const session=authClient.useSession()
  if(session.isPending)return <main aria-busy="true"/>
  if(session.error&&session.error.status!==503)return <main role="alert">{ui("Could not load your session.")}</main>
  const owner=session.data?.user.id??null
  return <Workspace key={owner??'guest'} route={route} owner={owner}/>
}

async function preparePhoto(blob:Blob,name:string){
  const ref=await importImage(blob,name)
  const image=new Image()
  image.src=ref.data
  await image.decode()
  return {...ref,ratio:image.width/image.height}
}

function Workspace({route,owner}:Pick<Props,'route'|'owner'>){
  const ui=useCopy()
  const character=usePathname()==='/image/character-swap'
  const [pair,change]=useState<Pair>({})
  const [projectError,fail]=useState(false)
  useEffect(()=>{
    const id=new URLSearchParams(location.search).get('project')
    if(!id)return
    let active=true
    async function read(){
      const project=(await projects(owner)).find(p=>p.id===id)
      if(!project)throw Error()
      const target=await preparePhoto(await projectImage(project),project.name)
      if(active)change(pair=>pair.target?pair:{...pair,target})
    }
    void read().catch(()=>{if(active)fail(true)})
    return ()=>{active=false}
  },[owner])
  // Keep the scene and identity across tabs. A new combination needs its own price and consent.
  return <>{projectError&&!pair.target&&<p role="alert">{ui("Could not load this Layers project. Choose another image.")}</p>}
    <Form key={[character,pair.source?.id,pair.target?.id].join('/')}
      route={route} owner={owner} character={character} pair={pair} change={change}/></>
}

function Form({route,owner,character,pair,change}:Props){
  const router=useRouter()
  const fr=useLanguage()==='fr'
  const t=useCopy()
  const face=t('Face Swap','Échange de visage')
  const person=t('Character Swap','Échange de personnage')
  const title=character?person:face
  const roles={
    target:character?[t('Scene','Scène'),t('Add the scene to place them in','Ajoute la scène où placer le personnage')]:
      [t('Target picture','Photo cible'),t('Add the photo to edit','Ajoute la photo à modifier')],
    source:character?[t('Character','Personnage'),t('Add the character to use','Ajoute le personnage à utiliser')]:
      [t('Face','Visage'),t('Add the face to use','Ajoute le visage à utiliser')]
  }
  const slots:Slot[]=character?['source','target']:['target','source']
  const [picker,setPicker]=useState<Slot>()
  const [drag,setDrag]=useState<Slot>()
  const [consent,setConsent]=useState(false)
  const [message,setMessage]=useState('')
  const [loading,setLoading]=useState(false)
  const [before,setBefore]=useState(false)
  const dialog=useRef<HTMLDialogElement>(null)
  const {model,chooseModel,price,pending,busy,notice,error,result,run,retry,reset}=useSwap(owner,route,character,pair)
  const modelName=studioImageModels.find(entry=>entry.id===model)!.name
  const locked=busy||loading||!!pending
  const available=!!price&&!price.unavailable&&!price.missingKey&&consent&&!locked&&!result
  const amount=price&&(price.totalCents===null?t('Billed by usage','Selon utilisation'):
    <Money cents={price.totalCents} source={price.currency} original={(price.estimated?t('Est. ','Env. '):'')+money(price.totalCents,price.currency)}/>)
  useEffect(()=>{document.title=title+' · Esquisse'},[title])
  useEffect(()=>{dialog.current?.close()},[price])

  async function pick(slot:Slot,blob:Blob,name:string,drop=false){
    const ref=await preparePhoto(blob,name)
    if(ref.digest===pair[slot==='source'?'target':'source']?.digest)
      throw Error(t('Choose two different images.','Choisis deux images différentes.'))
    if(drop)await storeMedia(owner,[{id:ref.id,blob,name,type:'image',date:new Date().toISOString()}])
    change({...pair,[slot]:ref})
  }
  async function edit(){
    setLoading(true)
    try{
      const response=await fetch(result)
      if(!response.ok)throw Error()
      const project=await createProject(await response.blob(),title,model)
      await projects(owner,project)
      router.push('/image/edit?project='+project.id)
    }catch{setMessage(t('Unable to open the result in Layers.','Impossible d’ouvrir le résultat dans Layers.'));setLoading(false)}
  }
  const steps=character?[
    [t('Choose a character','Choisis un personnage'),t('Use a clear view of their face, hair and outfit.','Choisis une image où le visage, les cheveux et la tenue sont bien visibles.')],
    [t('Choose the scene','Choisis la scène'),t('Pick a scene with one main subject. Their pose and framing guide the result.','Privilégie une scène avec un sujet principal. Sa pose et le cadrage guideront le résultat.')]
  ]:[
    [t('Choose a photo','Choisis une photo'),t('Start with the photo whose pose, setting and outfit you want to keep.','Pars de la photo dont tu veux garder la pose, le décor et la tenue.')],
    [t('Add a face','Ajoute un visage'),t('Use a clear portrait taken from a similar angle, with no obstructions.','Utilise un portrait net, pris sous un angle similaire, avec le visage dégagé.')]
  ]
  steps.push([t('Review and swap','Vérifie et lance l’échange'),t('Check your images and the price. Confirm to generate, then download or keep editing.','Vérifie les images et le prix. Confirme pour générer, puis télécharge le résultat ou poursuis la retouche.')])

  const unavailable=fr&&price?.unavailable?.startsWith('Sign in with the configured pilot account')?
    'Connecte-toi au compte pilote pour lancer la génération.':price?.unavailable
  return <main className="sw-page" >
    <nav aria-label={t('Image tools','Outils image')}>
      {[face,person].map((label,i)=><a key={label} aria-current={label===title?'page':undefined}
        href={i?'/image/character-swap':'/image/face-swap'} onClick={e=>{
          if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return
          e.preventDefault()
          if(!busy&&!loading&&label!==title)history.pushState(null,'',e.currentTarget.href)
        }}>{label}</a>)}
    </nav>
    <div className="sw-card">
      <section className="sw-form">
        <h1>{title}</h1>
        <p>{character?t('Swap characters realistically','Échange des personnages de façon réaliste'):t('Put a face onto another photo','Place un visage sur une autre photo')}</p>
        <div className="sw-pair">
          {slots.map(slot=>{
            const [label,hint]=roles[slot]
            const photo=pair[slot]
            return <div key={slot} className="sw-slot">
              <button className="sw-pick" aria-label={label} disabled={locked} data-drag={drag===slot} data-filled={!!photo}
                title={photo?t('Replace image','Remplacer l’image'):hint} onClick={()=>setPicker(slot)}
                onDragOver={e=>{e.preventDefault();if(!locked)setDrag(slot)}} onDragLeave={()=>setDrag(undefined)}
                onDrop={async e=>{
                  e.preventDefault();setDrag(undefined)
                  const file=e.dataTransfer.files[0]
                  if(!file||locked)return
                  setLoading(true)
                  try{await pick(slot,file,file.name,true)}
                  catch(e){setMessage(e instanceof Error?e.message:'Invalid image.')}
                  finally{setLoading(false)}
                }}>
                {photo?<img src={photo.data} alt=""/>:<span className="sw-symbol">{slot==='source'?
                  <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><circle cx="9" cy="9" r="3.5"/><path d="M2 20a7 7 0 0 1 14 0m-1-16a3.5 3.5 0 0 1 2 6.5m0 3a6 6 0 0 1 5 5"/></svg>:
                  <Icon name="gallery"/>}</span>}
                <strong>{label}</strong>{!photo&&<small>{hint}</small>}
              </button>
              {photo&&<button className="sw-remove" disabled={locked} aria-label={t('Remove ','Retirer ')+label}
                onClick={()=>change({...pair,[slot]:undefined})}><Icon name="close"/></button>}
            </div>
          })}
        </div>
        <label className="sw-consent"><input type="checkbox" checked={consent} disabled={locked||!!result} onChange={e=>setConsent(e.target.checked)}/>
          {t('I’m pictured here or have permission from the people shown to use their images. I won’t use the result to impersonate anyone or mislead others.','Je suis la personne sur ces photos ou j’ai l’autorisation des personnes représentées. Je n’utiliserai pas le résultat pour usurper une identité ou tromper qui que ce soit.')}</label>
        {result?<button className="sw-action" disabled={loading} onClick={()=>{setBefore(false);setConsent(false);setMessage('');reset()}}>{t('New swap','Nouvel échange')}</button>:
          pending?<button className="sw-action" disabled={busy} onClick={()=>void run()}>{busy?t('Processing…','Traitement en cours…'):t('Check status','Vérifier le statut')}</button>:
          <button className="sw-action" disabled={!available} onClick={()=>dialog.current?.showModal()}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20V4m-7 7 7-7 7 7"/></svg>
            {title}{amount&&<span>{amount}</span>}
          </button>}
        <div className="sw-model">
          <span>{t('Model','Modèle')}</span>
          <ModelPicker value={model} include={supportsSwap} onChange={chooseModel} disabled={locked||!!result}/>
        </div>
        {(message||notice||error||price?.missingKey||price?.unavailable)&&<p className="sw-note" role="status">
          {message||notice||error||unavailable||t('Model unavailable.','Modèle indisponible.')}
          {error&&<button onClick={retry}>{t('Retry','Réessayer')}</button>}
          {pending&&!busy&&<button onClick={()=>{
            if(window.confirm(t('This does not cancel the request. Check the supplier account before starting another swap. Stop tracking?', 'La demande restera active. Vérifie le compte fournisseur avant de relancer. Arrêter le suivi ?')))reset()
          }}>{t('Stop tracking','Arrêter le suivi')}</button>}
        </p>}
      </section>
      <section className="sw-preview" aria-label={t('Result','Résultat')} aria-live="polite">
        {result?<><img src={before?pair.target?.data:result} alt={before?t('Original','Original'):title}
          onError={()=>setMessage(t('Image unavailable. Check My renders.','Image indisponible. Consulte Mes rendus.'))}/>
          <div className="sw-actions">
            {pair.target&&<button aria-pressed={before} onClick={()=>setBefore(!before)}>{before?t('After','Après'):t('Before','Avant')}</button>}
            <button disabled={loading} onClick={()=>void edit()}><Icon name="layers"/>{t('Edit','Modifier')}</button>
            <a href={result+'&download=1'} download><Icon name="download"/>{t('Download','Télécharger')}</a>
          </div></>:<div><span className="sw-symbol">{pending?<i/>:<Icon name="gallery"/>}</span>
          {pending?t('Waiting for your result…','En attente du résultat…'):t('Your new picture will appear here','Ta nouvelle image s’affichera ici')}</div>}
      </section>
    </div>
    <section className="sw-guide">
      <h2>{character?t('How to swap a character in 3 steps','Échanger un personnage en 3 étapes'):t('How to swap a face in 3 steps','Échanger un visage en 3 étapes')}</h2>
      <ol>{steps.map(([name,text])=><li key={name}><h3>{name}</h3><p>{text}</p></li>)}</ol>
    </section>
    {picker&&<AssetPicker owner={owner} close={()=>setPicker(undefined)} selected={[]} pick={(blob,name)=>pick(picker,blob,name)}/>}
    <dialog ref={dialog} className="sw-confirm" aria-label={title}>
      <h2>{title}</h2><p>{t('Send both images to','Envoyer les deux images à')} {price?.supplier} · {modelName}</p>
      <div><button onClick={()=>dialog.current?.close()}>{t('Cancel','Annuler')}</button>
      <button className="sw-action" disabled={!available} onClick={()=>{dialog.current?.close();if(available&&price)void run(price)}}>{t('Confirm','Confirmer')} {amount}</button></div>
    </dialog>
  </main>
}
