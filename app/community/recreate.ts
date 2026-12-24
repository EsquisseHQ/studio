import { samples, type Shot } from '../../lib/shot-catalog'
import { examples } from '../gallery'
import { collectAssets, libraryPreferences, type LibraryAsset } from '../assets/library-data'

const prompts:Record<string,string>={
  coupe:'Track a white coupe through a tunnel from a low rear three-quarter angle. Keep the car in focus as amber lights streak past.',
  concrete:'Slow push towards an oval opening in a raw concrete building. Keep the lines symmetrical as evening light falls across the walls.',
  wave:'Pull back from a rolling teal wave at water level. Silver foam catches the last light of dusk.',
  glide:'Follow the skateboarder at ground level. Match the approach, the quick flick of the board and the landing in one continuous take.',
  groove:'Frame the dancer head to toe in the studio. Follow the rhythm of the footwork with a subtle handheld camera move.',
  party:'Move through a group of friends dancing at a house party. Keep the camera close and let people cross the foreground.',
  band:'Film from within a concert crowd. Follow the audience swaying in time with the band on stage.',
  solo:'Frame the guitarist on stage in a vertical composition. Let the focus drift from the strings to the performer.',
  paws:'Close-up of a playful cat. Stay at eye level as the cat reaches towards the lens, with a soft background.',
  strum:'Hold a close shot of a guitar on stage. Keep the strings and the movement of the player’s hand sharp.',
  training:'Follow the athlete during football practice. Keep the ball in frame as the player accelerates.',
  shuffle:'A dancer shuffles across a living room. Keep the whole body in frame and the camera steady.',
  'floating-fall':'Follow a backward fall in slow motion. Suspend the subject and their belongings in midair, glide past the objects and pull back as gravity returns.',
  'eyes-in':'Start with a centered portrait. Push into a close-up of the eye and pass through the pupil to reveal a new scene.',
  'studio-slide':'Start on a studio portrait and slide sideways through a sequence of studio sets, keeping the subject fixed in frame.',
  'wild-ride':'Track the subject on a fast, playful ride. Hold focus on their face against the rush of motion behind them.',
  clones:'Reveal multiple copies of the subject moving in sync in the same location. Keep every reflection, shadow and outfit consistent.'
}

export function shotPrompt(s:Shot){
  return s.asset?.receipt?.prompt || s.asset?.motion?.prompt || s.asset?.videoEdit?.settings?.prompt ||
    prompts[s.id] || examples.find(x=>x.id===(s.id==='atelier'?'ambre':s.id))?.prompt ||
    (s.video?'Match the framing, camera movement and timing of the reference clip.':'Match the composition, lighting and colors of the reference image.')
}

export async function localShot(asset:LibraryAsset):Promise<Shot>{
  const base={id:'local-'+asset.id,asset,name:asset.name,source:'Your profile · Local'}
  if(asset.type==='video'){
    const media=document.createElement('video')
    media.preload='metadata'
    return new Promise(resolve=>{
      media.onloadedmetadata=()=>resolve({...base,video:asset.src,ratio:media.videoWidth+'/'+media.videoHeight,
        seconds:Number.isFinite(media.duration)?Math.round(media.duration):undefined,sound:asset.videoEdit?.settings?.sound})
      media.onerror=()=>resolve({...base,video:asset.src,ratio:'1/1'})
      media.src=asset.src
    })
  }
  if(asset.receipt)return {...base,image:asset.src,ratio:asset.receipt.width+'/'+asset.receipt.height}
  const image=new Image()
  image.src=asset.src
  await image.decode().catch(()=>{})
  return {...base,image:asset.src,ratio:image.naturalWidth?image.naturalWidth+'/'+image.naturalHeight:'1/1'}
}

export function displayRatio(w:number,h:number){
  const known=[[1,1],[9,16],[16,9],[3,4],[4,3],[4,5],[5,4],[2,3],[3,2],[21,9]]
  const match=known.find(([a,b])=>Math.abs(w/h-a/b)<.005)
  return match?match.join(':'):w+':'+h
}

export function orientation(s:Shot){
  const [w,h]=s.ratio.split('/').map(Number)
  return w>h?'Landscape':w<h?'Portrait':'Square'
}

export function draftUrl(s:Shot){
  if(s.asset?.videoEdit?.settings)return '/video/edit?rerun='+encodeURIComponent(s.asset.id)
  return (s.video?'/video':'/image')+'#recreate='+encodeURIComponent(s.id)
}

// Resolve only known Studio media or this account's selected profile shots.
export async function shotDraft(id:string,owner:string|null,video:boolean){
  const urls:string[]=[]
  try{
    let shot=samples.find(s=>s.id===id)
    if(!shot && owner && id.startsWith('local-')){
      const assetId=id.slice(6)
      const ids=JSON.parse(localStorage.getItem('esquisse.portfolio.'+owner)??'{}').shots
      if(Array.isArray(ids)&&ids.includes(assetId)&&!libraryPreferences(owner).states[assetId]?.trash){
        const items=await collectAssets(owner,blob=>{
          const url=URL.createObjectURL(blob)
          urls.push(url)
          return url
        })
        const asset=items.find(a=>a.id===assetId&&a.type!=='audio')
        if(asset)shot=await localShot(asset)
      }
    }
    if(!shot||!!shot.video!==video)throw Error('Shot unavailable')
    let prompt=shotPrompt(shot)
    const pack=new URLSearchParams(location.hash.slice(1)).get('pack')
    if(pack){
      const result=await fetch('/api/packs?id='+encodeURIComponent(pack),{cache:'no-store'})
      if(!owner||!result.ok)throw Error('Pack unavailable')
      const view:import('../../lib/creator-packs').PackView=await result.json()
      const item=view.pack.items.find(x=>x.shot===id)
      if(!item||(!view.saved&&!view.mine))throw Error('Import the pack first')
      prompt=item.prompt
    }
    const response=await fetch((shot.video||shot.image)!)
    if(!response.ok)throw Error('Media unavailable')
    const blob=await response.blob()
    const extension=blob.type.split('/')[1]?.split(';')[0]||(video?'mp4':'webp')
    const file=new File([blob],shot.asset?.name??shot.name.slice(0,100)+'.'+extension,{type:blob.type})
    const [w,h]=shot.ratio.split('/').map(Number)
    return {shot,file,prompt,ratio:displayRatio(w,h)}
  }finally{urls.forEach(url=>URL.revokeObjectURL(url))}
}
