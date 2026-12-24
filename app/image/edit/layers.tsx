'use client'
import { useCopy } from '../../i18n'

import {useEffect,useRef,useState} from 'react'
import dynamic from 'next/dynamic'
import {authClient} from '../../../lib/auth-client'
import type {ImageTool} from '../../../lib/image-tools'
import type {NanoRoute} from '../../../lib/nano-routes'
import {studioImageModels,type StudioModelId} from '../../../lib/studio-image-models'
import {Navigation} from '../../navigation'
import {ModelPicker} from '../model-picker'
import {createProject,projects,type Project} from './projects'
import {Icon} from './icons'
import {Picture} from './picture'

const Editor=dynamic(()=>import('./editor').then(module=>module.Editor))
function prepareEditor(){void import('./editor').catch(()=>{/* Retry when opening the editor. */})}

const examples=[
  ['Relight','concrete'],['Inpaint','coupe'],['Layer decomposition','portrait'],['Edit text','wave'],['Effects','iris'],
]

type Props={initialTool?:ImageTool,nanoRoute:NanoRoute}
export function Layers(props:Props){
  const ui=useCopy()
  const session=authClient.useSession()
  if(session.isPending)return <main aria-busy="true"/>
  if(session.error&&session.error.status!==503)return <main role="alert">{ui("Could not load your session.")}</main>
  const owner=session.data?.user.id??null
  return <Library {...props} key={owner??'guest'} owner={owner}/>
}

function Library({initialTool,nanoRoute,owner}:Props&{owner:string|null}) {
  const ui=useCopy()
  const [items,setItems]=useState<Project[]>([])
  const [current,setCurrent]=useState<Project>()
  const [model,setModel]=useState<StudioModelId>('demo')
  const [index,setIndex]=useState(2)
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const [restoring,setRestoring]=useState(true)
  const opening=restoring&&(!!initialTool||typeof window!=='undefined'&&new URLSearchParams(window.location.search).has('project'))
  const [favorites,setFavorites]=useState(false)
  const input=useRef<HTMLInputElement>(null)
  const writes=useRef(Promise.resolve())
  const visible=favorites?items.filter(p=>p.favorite):items
  const [title,photo]=examples[index]

  useEffect(()=>{
    let active=true
    async function load(){
      const search=location.search
      const query=new URLSearchParams(search)
      const requested=studioImageModels.find(entry=>entry.id===query.get('model'))
      if(requested)setModel(requested.id)
      try {
        await writes.current
        const list=await projects(owner)
        if(!active)return
        // A new import can complete while the project shelf is still loading.
        if(location.search!==search){
          setItems(current=>[...current,...list.filter(p=>!current.some(c=>c.id===p.id))])
          return
        }
        setItems(list)
        const found=list.find(p=>p.id===query.get('project'))
        if(found)setCurrent(found)
        else if(query.has('project')){setCurrent(undefined);setError('Project unavailable in this browser.')}
        else if(initialTool&&query.has('tool')){
          const blob=await fetch('/studies/portrait.webp').then(r=>r.blob())
          const p=await createProject(blob,'Backlit portrait','demo')
          if(active)setCurrent(p)
        }else setCurrent(undefined)
      }catch{if(active)setError('Local projects unavailable. Download your edits to keep them.')}
      finally{if(active)setRestoring(false)}
    }
    void load()
    window.addEventListener('popstate',load)
    return ()=>{active=false;window.removeEventListener('popstate',load)}
  },[owner,initialTool])

  function save(p:Project) {
    if(new URLSearchParams(location.search).has('tool'))history.replaceState(null,'','/image/edit?project='+p.id)
    setItems(old=>[p,...old.filter(i=>i.id!==p.id)])
    writes.current=writes.current.then(()=>projects(owner,p)).then(()=>{},()=>{
      setError('Project could not be saved in this browser. Download your edits to keep them.')
    })
  }
  function open(p:Project){
    setError('')
    history.pushState(null,'','/image/edit?project='+p.id)
    setCurrent(p)
  }
  async function start(file?:File){
    setBusy(true)
    try{
      const data=file??await (await fetch('/studies/'+photo+'.webp')).blob()
      const [next]=await Promise.all([
        createProject(data,file?.name.replace(/\.[^.]+$/,'')||title,model),
        import('./editor')
      ])
      open(next)
      save(next)
    }catch{setError('Choose a valid PNG, JPEG or WebP image.')}
    finally{setBusy(false)}
  }
  async function remove(p:Project){
    if(!window.confirm('Delete “'+p.name+'” from this browser?'))return
    try{
      await writes.current
      await projects(owner,p.id)
      setItems(old=>old.filter(i=>i.id!==p.id))
      if(current){history.replaceState(null,'','/image/edit');setCurrent(undefined)}
    }catch{setError('Could not delete the project.')}
  }
  if(current)return <Editor key={current.id} project={current} owner={owner} nanoRoute={nanoRoute} remove={()=>void remove(current)}
    initialTool={typeof window!=='undefined'&&new URLSearchParams(location.search).has('tool')?initialTool:undefined} save={save} warning={error} close={()=>{
      history.replaceState(null,'','/image/edit')
      setCurrent(undefined)
    }}/>
  return <><Navigation/><main className="ly-home" aria-busy={busy||opening} onDragOver={e=>e.preventDefault()} onDrop={e=>{
    e.preventDefault()
    if(!busy&&!opening&&e.dataTransfer.files[0])void start(e.dataTransfer.files[0])
  }}>
    <div className="ly-showcase" inert={busy||opening}>
      {examples.map(([label,art],i)=>{
        const offset=(i-index+7)%5-2
        return <button key={art} data-pos={offset} aria-label={label} aria-pressed={!offset}
          onClick={()=>setIndex(i)}>
          <img src={'/studies/'+art+'.webp'} alt=""/>
          {art==='portrait'&&<b>FORM<br/>STUDY</b>}
          {art==='wave'&&<b>TIDE</b>}
          <span><Icon name={(['relight','inpaint','layers','text','grade'] as const)[i]}/>{label}</span>
        </button>
      })}
    </div>
    <div className="ly-arrows">
      <button aria-label={ui("Previous capability")} onClick={()=>setIndex((index+4)%5)}><Icon name="back"/></button>
      <button aria-label={ui("Next capability")} onClick={()=>setIndex((index+1)%5)}><Icon name="next"/></button>
    </div>
    <div className="ly-intro">
      <span className="ly-mark"><Icon name="layers"/>Esquisse Layers</span>
      <h1>{ui("Turn flat images")}<br/>{ui("into editable layers.")}</h1>
      <p>{ui("Separate elements, adjust the light and edit your image layer by layer.")}</p>
      <div className="ly-start">
        <ModelPicker value={model} onChange={setModel} disabled={busy||opening}/>
        <button className="ly-primary" disabled={busy||opening} onFocus={prepareEditor} onPointerEnter={prepareEditor} onClick={()=>input.current?.click()}><Icon name="plus"/>{ui("Upload Media")}</button>
      </div>
      <input hidden type="file" ref={input} aria-label={ui("Source image")} accept="image/png,image/jpeg,image/webp" onChange={e=>{
        if(e.target.files?.[0])void start(e.target.files[0])
        e.target.value=''
      }}/>
      <button className="ly-example" disabled={busy||opening} onFocus={prepareEditor} onPointerEnter={prepareEditor} onClick={()=>void start()}>{ui("Try a sample")}</button>
      {error&&<p role="alert">{error}</p>}
    </div>
    <section className="ly-shelf">
      <div><h2>{ui("My projects")}</h2><button aria-pressed={favorites} onClick={()=>setFavorites(!favorites)}><Icon name="heart"/>{ui("Favorites")}</button></div>
      <div className="ly-projects">
        {!visible.length&&!busy&&!restoring&&<button className="ly-empty" onClick={()=>favorites?setFavorites(false):input.current?.click()}>
          <Icon name={favorites?'heart':'plus'}/>{favorites?ui("Show all projects"):ui("New project")}</button>}
        {visible.map(p=><article key={p.id}>
          <button aria-label={'Open project '+p.name} onClick={()=>open(p)}><Picture data={p.thumbnail}/><strong>{p.name}</strong></button>
          <button aria-label={'Delete project '+p.name} onClick={()=>void remove(p)}><Icon name="remove"/></button>
        </article>)}
      </div>
    </section>
  </main></>
}
