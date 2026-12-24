import { Label } from '../../i18n'
import {useEffect,useRef,useState,type CSSProperties,type ReactNode} from 'react'
import {libraryPreferences,type AssetState} from '../../assets/library-data'
import {storeMedia} from '../../assets/media-store'
import {matchesPeriod} from '../../image/gallery-date-filter'
import {HistoryControls,type HistoryFilters,type HistoryLayout} from '../history-controls'
import {VideoIcon} from '../video-media'
import {quickActions,type QuickAction} from '../../../lib/video-edit'
import type {Clip} from './clip'

export type Action=QuickAction|'open'|'regenerate'|'reuse'|'like'|'folder'|'publish'|'delete'|'download'|'share'|'copy'|'select'
type Task={kind:'open'|'folder'|'publish'|'delete'|'share',items:Clip[]}
type Icon=React.ComponentProps<typeof VideoIcon>['name']
const quickIcons:Record<QuickAction,Icon>={translate:'web',voice:'mic',palette:'palette',relight:'relight'}
export type CardActions={run:(action:Action)=>void,liked:boolean,checked:boolean,failed:()=>void,quick:QuickAction}

async function blobOf(c:Clip){
  if(c.blob)return c.blob
  const result=await fetch(c.url)
  if(!result.ok)throw Error('Could not read the file.')
  return result.blob()
}
function saveAs(url:string,name:string){
  const link=document.createElement('a')
  link.href=url;link.download=name;link.click()
}
function videoLink(c:Clip){
  const url=new URL(['/video/upscale','/video/effects'].includes(location.pathname)?location.pathname:'/video/edit',location.href)
  url.searchParams.set('clip',c.id)
  return url.href
}
export function useGallery(owner:string|null,clips:Clip[],busy:boolean,launch:(c:Clip,action:QuickAction|'reuse'|'regenerate')=>void,remove:(ids:string[])=>void){
  const [prefs,setPrefs]=useState<ReturnType<typeof libraryPreferences>>()
  const [filters,filter]=useState<HistoryFilters>({})
  const [layout,view]=useState<HistoryLayout>('list')
  const [size,resize]=useState(2)
  const [checked,check]=useState<string[]>([])
  const [failed,fail]=useState<string[]>([])
  const [task,show]=useState<Task>()
  const [quick,setQuick]=useState<QuickAction>('voice')
  const [message,tell]=useState('')
  const [undo,setUndo]=useState<string[]>([])
  const [pending,wait]=useState(false)
  const [folder,setFolder]=useState('')
  const [published,setPublished]=useState<string[]>([])
  const portfolioKey='esquisse.portfolio.'+owner
  const viewKey='esquisse.video.edit.view.'+(owner??'guest')
  function refresh(){
    setPrefs(libraryPreferences(owner))
    if(owner)setPublished(JSON.parse(localStorage.getItem(portfolioKey)??'{}').shots??[])
  }
  useEffect(()=>{
    try{
      refresh()
      const v=JSON.parse(localStorage.getItem(viewKey)??'{}')
      if(['list','grid','masonry'].includes(v.layout))view(v.layout)
      if(Number.isInteger(v.size)&&v.size>=0&&v.size<=4)resize(v.size)
      if(Object.hasOwn(quickActions,v.quick))setQuick(v.quick)
    }catch{tell('Could not read gallery preferences.')}
    window.addEventListener('storage',refresh)
    return ()=>window.removeEventListener('storage',refresh)
  },[owner])
  useEffect(()=>{
    if(!prefs)return
    try{localStorage.setItem(viewKey,JSON.stringify({layout,size,quick}))}catch{tell('Could not save your view.')}
  },[layout,size,quick,prefs,viewKey])
  useEffect(()=>{
    if(!message)return
    const id=setTimeout(()=>{tell('');setUndo([])},6000)
    return ()=>clearTimeout(id)
  },[message])
  function update(ids:string[],change:(prev:AssetState)=>AssetState){
    const {prefix,states}=libraryPreferences(owner)
    for(const id of ids)localStorage.setItem(prefix+'item.'+id,JSON.stringify(change(states[id]??{})))
    refresh()
  }
  const available=clips.filter(c=>!prefs?.states[c.id]?.trash)
  const visible=available.filter(c=>{
    const state=prefs?.states[c.id]
    return (!filters.models?.length||filters.models.includes(c.engine))&&matchesPeriod(filters.period,c.date,new Date())&&
      (!filters.liked||state?.favorite)&&(!filters.downloaded||state?.downloaded)&&(!filters.hideFailed||!failed.includes(c.id))
  })
  const chosen=visible.filter(c=>checked.includes(c.id))
  function clear(){filter({});check([])}
  async function materialize(items:Clip[]){
    const samples=items.filter(c=>!c.blob)
    if(samples.length)await storeMedia(owner,await Promise.all(samples.map(async c=>({
      id:c.id,name:c.name,type:'video' as const,date:c.date??new Date().toISOString(),blob:await blobOf(c),
      videoEdit:{tool:'sample',engine:c.engine,description:c.description}
    }))))
  }
  async function perform(fn:()=>Promise<void>){
    if(pending)return
    wait(true)
    try{await fn()}catch(err){
      if(!(err instanceof DOMException&&err.name==='AbortError'))tell(err instanceof Error?err.message:'Could not finish the action.')
    }finally{wait(false)}
  }
  function run(action:Action,items:Clip[]){
    if(!items.length||busy||pending)return
    const c=items[0],ids=items.map(v=>v.id)
    setUndo([]);tell('')
    switch(action){
      case 'select':check(prev=>prev.includes(c.id)?prev.filter(id=>id!==c.id):[...prev,c.id]);return
      case 'like':{
        const like=items.some(v=>!prefs?.states[v.id]?.favorite)
        return perform(async()=>{
          if(like)await materialize(items)
          update(ids,state=>({...state,favorite:like}));tell(like?'Added to favourites':'Removed from favourites')
        })
      }
      case 'copy':return perform(async()=>{
        await navigator.clipboard.writeText(c.recipe?.settings?.prompt||c.description)
        tell('Prompt copied')
      })
      case 'download':return perform(async()=>{
        if(items.length===1)saveAs(c.url,c.name)
        else{
          const {zipSync}=await import('fflate')
          const entries:Record<string,Uint8Array>={}
          let total=0
          for(const [i,item] of items.entries()){
            const file=await blobOf(item)
            if((total+=file.size)>300000000)throw Error('Choose fewer videos for a ZIP under 300 MB.')
            entries[(i+1)+'-'+item.name.replace(/[\\/]/g,'-')]=new Uint8Array(await file.arrayBuffer())
          }
          const url=URL.createObjectURL(new Blob([new Uint8Array(zipSync(entries,{level:0}))],{type:'application/zip'}))
          saveAs(url,'Esquisse-videos.zip');setTimeout(()=>URL.revokeObjectURL(url),60000)
        }
        update(ids,state=>({...state,downloaded:true}))
      })
      case 'folder':case 'delete':case 'publish':case 'open':case 'share':
        document.querySelectorAll<HTMLVideoElement>('.ve-player video').forEach(v=>v.pause())
        refresh();setFolder('');show({kind:action,items});return
      default:
        if(action!=='reuse'&&action!=='regenerate')setQuick(action)
        clear();view('list');launch(c,action)
    }
  }
  function actions(c:Clip):CardActions{
    return {quick,liked:!!prefs?.states[c.id]?.favorite,checked:checked.includes(c.id),
      failed:()=>fail(prev=>prev.includes(c.id)?prev:[...prev,c.id]),run:action=>void run(action,[c])}
  }
  const controls=<HistoryControls filters={filters} models={[...new Set(available.map(c=>c.engine))].sort()}
    change={value=>{check([]);filter(value)}} layout={layout} setLayout={view} size={size} setSize={resize}/>
  const selection=chosen.length>0&&<div className="ve-selection" inert={busy||pending}>
    <strong>{chosen.length} <Label text="selected"/></strong>
    <button onClick={()=>check(visible.map(c=>c.id))}><Label text="Select all"/></button>
    {([['like','heart','Like'],['folder','folderPlus','Add to folder'],['download','download','Download'],['delete','trash','Delete']] as const).map(([action,icon,label])=>
      <button key={action} aria-label={label+' selected'} title={label} onClick={()=>void run(action,chosen)}><VideoIcon name={icon}/></button>)}
    <button aria-label="Clear selection" onClick={()=>check([])}><VideoIcon name="close"/></button>
  </div>
  const c=task?.items[0],ids=task?.items.map(c=>c.id)??[]
  const publishedHere=c&&published.includes(c.id)
  function addToFolder(id?:string){
    if(!task||!prefs)return
    void perform(async()=>{
      await materialize(task.items)
      const key=id??crypto.randomUUID()
      if(!id)localStorage.setItem(prefs.prefix+'project.'+key,JSON.stringify({id:key,name:folder.trim()}))
      update(ids,state=>({...state,projects:[...new Set([...(state.projects??[]),key])]}))
      show(undefined);check([]);tell('Added to folder')
    })
  }
  const notice=message&&<div role="status" className="ve-notice">{message}
    {undo.length>0&&<button onClick={()=>{update(undo,s=>({...s,trash:false}));setUndo([]);tell('Restored')}}><Label text="Undo"/></button>}
    <button aria-label="Dismiss" onClick={()=>{tell('');setUndo([])}}><VideoIcon name="close"/></button>
  </div>
  const dialogs=task&&c?<Modal close={()=>show(undefined)} title={{open:c.name,share:'Share',folder:'Add to folder',publish:publishedHere?'Unpublish':'Publish',delete:'Move to trash?'}[task.kind]}>
    <div inert={pending}>
    {task.kind==='open'&&<>
      <video src={c.url} controls autoPlay playsInline/>
      <p>{c.engine} · {c.description}</p>
      <button onClick={()=>{show(undefined);void run('reuse',[c])}}><Label text="Reuse"/></button>
      <button onClick={()=>void run('download',[c])}><Label text="Download"/></button>
    </>}
    {task.kind==='share'&&<>
      <p><Label text="This link opens the clip in this browser and account. Share the file to send it to someone else."/></p>
      <button onClick={()=>void perform(async()=>{await navigator.clipboard.writeText(videoLink(c));show(undefined);tell('Local link copied')})}><Label text="Copy local link"/></button>
      <button onClick={()=>{show(undefined);void run('copy',[c])}}><Label text="Copy prompt"/></button>
      <button onClick={()=>void perform(async()=>{
        const blob=await blobOf(c),files=[new File([blob],c.name,{type:blob.type})]
        if(!navigator.canShare?.({files})){show(undefined);saveAs(c.url,c.name);update([c.id],s=>({...s,downloaded:true}));tell('File sharing unavailable. Download started.');return}
        await navigator.share({files,title:c.name});show(undefined)
      })}><Label text="Share file"/></button>
    </>}
    {task.kind==='folder'&&<>
      <form onSubmit={e=>{e.preventDefault();if(folder.trim())addToFolder()}}>
        <input aria-label="Folder name" placeholder="New folder name" value={folder} maxLength={70} onChange={e=>setFolder(e.target.value)}/>
        <button disabled={!folder.trim()}>Create &amp; add</button>
      </form>
      {prefs?.projects.map(p=><button key={p.id} onClick={()=>addToFolder(p.id)}><VideoIcon name="folder"/>{p.name}
        {ids.every(id=>prefs.states[id]?.projects?.includes(p.id))&&<VideoIcon name="check"/>}</button>)}
    </>}
    {task.kind==='publish'&&(owner?<><p>{publishedHere?'Remove this video from':'Add this video to'} <Label text="your profile’s Shots in this browser. No public upload."/></p>
      <button onClick={()=>void perform(async()=>{
        if(!publishedHere)await materialize([c])
        const portfolio=JSON.parse(localStorage.getItem(portfolioKey)??'{}')
        const shots=new Set<string>(portfolio.shots??[])
        if(publishedHere)shots.delete(c.id);else shots.add(c.id)
        localStorage.setItem(portfolioKey,JSON.stringify({...portfolio,shots:[...shots]}))
        refresh();show(undefined);tell(publishedHere?'Removed from Shots':'Published to profile Shots')
      })}>{publishedHere?'Remove from Shots':'Publish to Shots'}</button></>:<><p><Label text="Sign in to publish to your profile. Guest videos stay in this browser’s guest library."/></p><a href="/profile"><Label text="Open profile"/></a></>)}
    {task.kind==='delete'&&<><p>{ids.length===1?c.name:ids.length+' videos'} <Label text="· Restore from My renders → Trash."/></p>
      <button className="ve-danger" onClick={()=>void perform(async()=>{
        await materialize(task.items)
        update(ids,s=>({...s,trash:true}));remove(ids);check([]);show(undefined);setUndo(ids);tell('Moved to trash')
      })}><Label text="Move to trash"/></button></>}
    </div>{notice}
  </Modal>:notice
  return {actions,controls,selection,dialogs,clear,available,visible,layout,size,style:{
    '--card-width':['200px','260px','345px','480px','100vw'][size],
    '--list-width':['55%','75%','100%','100%','100%'][size],
    '--list-height':[42,60,82,88,100][size]+'dvh'
  } as CSSProperties}
}

function Modal({title,close,children}:{title:string,close:()=>void,children:ReactNode}){
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{const d=ref.current!;d.showModal();return ()=>d.close()},[])
  return <dialog ref={ref} aria-label={title} className="ve-action-dialog" onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}>
    <section><header><h2>{title}</h2><button aria-label="Close" onClick={close}><VideoIcon name="close"/></button></header>{children}</section>
  </dialog>
}

export function ClipActions({actions,clip,disabled,standalone,frameMode,details,toggleDetails}:{
  actions:CardActions,clip:Clip,disabled:boolean,standalone?:'upscale'|'effects',frameMode:boolean,details:boolean,toggleDetails:()=>void
}){
  const {quick,run,checked,liked}=actions
  const [menu,open]=useState<'more'|'quick'>()
  const pop=useRef<HTMLDivElement>(null)
  const anchor=useRef<HTMLButtonElement|null>(null)
  function toggle(e:React.MouseEvent<HTMLButtonElement>,kind:typeof menu){
    anchor.current=e.currentTarget
    open(menu===kind?undefined:kind)
  }
  useEffect(()=>{
    if(!menu)return
    const el=pop.current!,btn=anchor.current!
    const position=()=>{
      const r=btn.getBoundingClientRect()
      el.style.left=Math.max(8,Math.min(innerWidth-el.offsetWidth-8,r.right-el.offsetWidth))+'px'
      const top=menu==='quick'?r.top-el.offsetHeight-6:r.bottom+5
      el.style.top=Math.max(8,Math.min(innerHeight-el.offsetHeight-8,top))+'px'
    }
    el.showPopover();position()
    const dismiss=()=>{if(!el.matches(':popover-open'))open(undefined)}
    el.addEventListener('toggle',dismiss)
    window.addEventListener('resize',position)
    window.addEventListener('scroll',position,true)
    return ()=>{el.removeEventListener('toggle',dismiss);el.hidePopover();window.removeEventListener('resize',position);window.removeEventListener('scroll',position,true)}
  },[menu])
  function row(action:Action,label:string,icon:Icon,more=false){
    return <button role="menuitem" className={action==='delete'?'ve-danger':''} key={action}
      onClick={()=>{open(undefined);run(action)}}><VideoIcon name={icon}/>{label}
      {(action==='palette'||action==='relight')&&<small aria-hidden="true"><Label text="New"/></small>}{more&&<VideoIcon name="arrow"/>}</button>
  }
  const quickRows=(ids:QuickAction[])=>ids.map(id=>row(id,quickActions[id],quickIcons[id]))
  return <>
    <input className="ve-select" aria-label={'Select '+clip.name} type="checkbox" checked={checked} disabled={disabled} onChange={()=>run('select')}/>
    <div className="ve-rail" inert={disabled}>
      <button aria-label={liked?'Unlike':'Like'} aria-pressed={liked} title={liked?'Unlike':'Like'} onClick={()=>run('like')}><VideoIcon name="heart"/></button>
      {!standalone&&<button aria-label="Reuse" title="Reuse" onClick={()=>run('reuse')}><VideoIcon name="copy"/></button>}
      <a href={clip.url} aria-label={'Download '+clip.name} download={clip.name} title="Download" onClick={e=>{e.preventDefault();run('download')}}><VideoIcon name="download"/></a>
      {standalone&&<button title="Shot details" aria-label="Show shot details" aria-pressed={details} onClick={toggleDetails}><VideoIcon name="detail"/></button>}
      <button aria-label="More actions" title="More actions" aria-expanded={menu==='more'} onClick={e=>toggle(e,'more')}><VideoIcon name="more"/></button>
    </div>
    {!standalone&&<div className="ve-quick" inert={disabled}>
      <button onClick={()=>run(quick)}><VideoIcon name={quickIcons[quick]}/>{quickActions[quick]}</button>
      <button aria-label="Quick actions" aria-expanded={menu==='quick'} onClick={e=>toggle(e,'quick')}><VideoIcon name="arrow"/></button>
    </div>}
    {menu&&<div ref={pop} popover="auto" role="menu" className="ve-more" aria-label={menu==='more'?'Video actions':'Quick actions'}>
      {menu==='quick'?quickRows(['translate','voice','palette','relight']):<>
        {row('open','Open','open')}{(!standalone||clip.recipe?.tool===standalone)&&row('regenerate','Regenerate','rerun')}
        {standalone?row('copy','Copy prompt','prompt'):quickRows(['palette','relight','translate','voice'])}{!frameMode&&row('reuse','Reuse','copy')}<hr/>
        {row('like',liked?'Unlike':'Like','heart')}{row('share','Share','share',true)}{row('folder','Add to folder','folderPlus',true)}
        {row('publish','Publish','upload')}<hr/>{row('download','Download','download')}<hr/>{row('delete','Delete','trash')}
      </>}
    </div>}
  </>
}
