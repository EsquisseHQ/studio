import { Label } from '../../i18n'
import {useEffect,useRef,useState} from 'react'
import {collectAssets,libraryPreferences,type LibraryAsset} from '../../assets/library-data'
import {storeMedia} from '../../assets/media-store'
import {projectImage,openImage,projects,type Project} from './projects'
import {Icon} from './icons'

const tabs=['Uploads','Image Generations','Liked'] as const
const sorts=['Last created','Last used','First created'] as const
const mediaTypes=['All','Images','Videos','Audio'] as const
type Props={
  owner:string|null
  close:()=>void
  pick:(blob:Blob,name:string,id:string,fromProject:boolean)=>Promise<void>
  video?:boolean
  videoOnly?:boolean
  audio?:boolean
  selected:string[]
}
type Item=Pick<LibraryAsset,'id'|'name'|'date'|'src'|'favorite'>&{fromProject?:boolean,video?:boolean,audio?:boolean,generated:boolean,used:number,project?:Project}

export function AssetPicker({owner,close,pick,selected,video=false,videoOnly=false,audio=false}:Props){
  const dialog=useRef<HTMLDialogElement>(null)
  const input=useRef<HTMLInputElement>(null)
  const [tab,setTab]=useState<typeof tabs[number]>('Uploads')
  const [media,setMedia]=useState<typeof mediaTypes[number]>('All')
  const [sort,setSort]=useState<typeof sorts[number]>('Last created')
  const [filter,setFilter]=useState(false)
  const [items,setItems]=useState<Item[]>([])
  const [busy,setBusy]=useState(false)
  const [loading,setLoading]=useState(true)
  const [error,setError]=useState('')
  const [reload,setReload]=useState(0)
  const prefix='esquisse.layers.used.'+(owner??'guest')+'.'
  useEffect(()=>{
    const el=dialog.current!
    el.showModal()
    return ()=>el.close()
  },[])
  useEffect(()=>{
    let live=true
    const urls:string[]=[]
    function src(blob:Blob){
      if(!live)return ''
      const url=URL.createObjectURL(blob)
      urls.push(url)
      return url
    }
    async function read(){
      const [assets,edits]=await Promise.all([collectAssets(owner,src),videoOnly?[]:projects(owner)])
      if(!live)return
      const {states}=libraryPreferences(owner)
      const rows:Item[]=assets.filter(a=>(a.type==='image'||video&&a.type==='video'||audio&&a.type==='audio')&&!states[a.id]?.trash).map(a=>({
        id:a.id,video:a.type==='video',audio:a.type==='audio',name:a.name,date:a.date,src:a.src,favorite:states[a.id]?.favorite??a.favorite,
        generated:!!(a.take||a.receipt||a.enhanced||a.reference?.origin==='render'),used:0
      }))
      for(const p of edits){
        rows.push({fromProject:true,id:p.id,name:p.name,date:new Date(p.modified).toISOString(),src:src(p.layers[0].unmasked??p.layers[0].data),generated:false,used:0})
        if(p.favorite)rows.push({fromProject:true,id:p.id+'-favorite',name:p.name,date:new Date(p.modified).toISOString(),src:src(p.thumbnail),generated:true,used:0,favorite:true,project:p})
      }
      setItems(rows.map(row=>({...row,used:Number(localStorage.getItem(prefix+row.id))||0})))
    }
    setLoading(true)
    void read().catch(()=>{if(live)setError('Could not load your library.')}).finally(()=>{if(live)setLoading(false)})
    return ()=>{live=false;urls.forEach(url=>URL.revokeObjectURL(url))}
  },[owner,reload,prefix,video,audio,videoOnly])
  async function choose(item:Item|File){
    if(busy)return
    setBusy(true);setError('');setFilter(false)
    try{
      const id=item instanceof File?crypto.randomUUID():item.id
      let blob:Blob
      if(item instanceof File){
        const movie=video&&item.type.startsWith('video/')
        if(videoOnly&&!movie)throw Error('Choose a video file.')
        const sound=audio&&item.type.startsWith('audio/')
        if(!movie&&!sound){
          if(!['image/png','image/jpeg','image/webp'].includes(item.type))throw Error('Unsupported file type.')
          await openImage(item)
        }
        await storeMedia(owner,[{id,blob:item,name:item.name,type:movie?'video':sound?'audio':'image',date:new Date().toISOString()}])
        blob=item
      }else if(item.project){
        blob=await projectImage(item.project)
      }else{
        const response=await fetch(item.src)
        if(!response.ok)throw Error('This image is unavailable.')
        blob=await response.blob()
      }
      await pick(blob,item.name,id,!(item instanceof File)&&!!item.fromProject)
      try{localStorage.setItem(prefix+id,String(Date.now()))}catch{/* Sorting is optional. */}
      close()
    }catch(e){setError(e instanceof Error?e.message:'Could not import this image.');setBusy(false)}
  }
  const visible=items.filter(a=>videoOnly?a.video:media==='All'||media===(a.audio?'Audio':a.video?'Videos':'Images'))
    .filter(a=>tab==='Liked'?a.favorite:!a.project&&a.generated===(tab==='Image Generations'))
    .sort((a,b)=>(sort==='Last used'?b.used-a.used:0)||(sort==='First created'?1:-1)*a.date.localeCompare(b.date))
  return <dialog ref={dialog} className="ly-assets" aria-label="Assets" onCancel={e=>{
    e.preventDefault()
    if(filter)setFilter(false)
    else if(!busy)close()
  }} onClick={e=>{
    if(e.target===e.currentTarget&&!busy)close()
    else if(!(e.target as Element).closest('.ly-filter'))setFilter(false)
  }} onDragOver={e=>e.preventDefault()} onDrop={e=>{
    e.preventDefault()
    if(e.dataTransfer.files[0])void choose(e.dataTransfer.files[0])
  }}>
    <div inert={busy}>
      <header>
        {tabs.map(t=><button key={t} aria-pressed={tab===t} onClick={()=>setTab(t)}>{video&&t==='Image Generations'?'Generations':t}</button>)}
        <button aria-label="Close assets picker" onClick={close}><Icon name="close"/></button>
      </header>
      {audio&&video&&<div className="cn-reference-types" role="group" aria-label="Reference type">
        {mediaTypes.map(type=><button key={type} aria-pressed={type===media} onClick={()=>setMedia(type)}>{type}</button>)}
      </div>}
      <section>
        <div className="ly-filter"><strong>{busy?'Adding media…':video&&tab==='Image Generations'?'Generations':tab}</strong>
          <button aria-expanded={filter} onClick={()=>setFilter(!filter)}><Icon name="filter"/><Label text="Filter"/></button>
          {filter&&<div role="group" aria-label="Sort by"><span><Label text="Sort by"/></span>{sorts.map(s=>
            <button key={s} aria-pressed={sort===s} onClick={()=>{setSort(s);setFilter(false)}}>{s}{s===sort&&<Icon name="check"/>}</button>)}</div>}
        </div>
        {error&&<p role="alert">{error} <button onClick={()=>{setError('');setReload(n=>n+1)}}><Label text="Retry"/></button></p>}
        <div className="ly-tiles" key={tab+media}>
          <input ref={input} hidden type="file" aria-label={video?'Upload media file':'Upload image'} accept={[
            !videoOnly&&(media==='All'||media==='Images')&&'image/png,image/jpeg,image/webp',
            video&&(media==='All'||media==='Videos')&&'video/*',
            audio&&(media==='All'||media==='Audio')&&'audio/*'
          ].filter(Boolean).join(',')} onChange={e=>{
            const file=e.target.files?.[0];if(file)void choose(file);e.target.value=''
          }}/>
          {tab==='Uploads'&&<button className="ly-upload-tile" onClick={()=>input.current?.click()}><Icon name="cloud"/><Label text="Upload file"/></button>}
          {visible.map(a=><button key={a.id} aria-label={'Select '+a.name} title={a.name} disabled={selected.includes(a.id)} onClick={()=>void choose(a)}>
            {a.audio?<span className="ce-sound-tile">♫ {a.name}</span>:a.video?<video src={a.src} muted preload="metadata"/>:<img src={a.src} loading="lazy" alt=""/>}{selected.includes(a.id)&&<Icon name="check"/>}
          </button>)}
          {!visible.length&&<p>{loading?'Loading…':tab==='Uploads'?'Drop a file here.':audio?'No matching references.':tab==='Liked'?'Your liked images will appear here.':'Your generated images will appear here.'}</p>}
        </div>
      </section>
    </div>
  </dialog>
}
