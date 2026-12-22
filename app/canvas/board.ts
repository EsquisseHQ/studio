import {z} from 'zod'
import {studioImageModels} from '../../lib/studio-image-models'
import {videoModels} from '../video/video-models'

const kinds=['prompt','image','video','media','page','note','text','heart','shape','ink','comment','table','voice','voiceover','translate','assistant'] as const
export type Kind=typeof kinds[number]
export type Point={x:number,y:number}
export type View=Point&{z:number}
const item=z.object({
  id:z.string().uuid(),parent:z.string(),kind:z.enum(kinds),text:z.string(),color:z.string().regex(/^#[0-9a-f]{6}$/i),
  x:z.number(),y:z.number(),w:z.number().positive(),h:z.number().positive(),
  model:z.string().optional(),path:z.string().regex(/^[MLl0-9., -]+$/).optional(),
  art:z.enum(['chrome','portrait','coupe','concrete','wave','iris']).optional(),
  cells:z.array(z.array(z.string()).min(1)).min(1).optional(),
  rate:z.number().min(.5).max(2).optional(),
  source:z.string().optional(),target:z.string().optional(),translation:z.string().optional(),
  answer:z.string().optional(),
  data:z.string().regex(/^data:(image\/(png|jpeg|webp)|video\/(mp4|webm|quicktime)|audio\/[a-z0-9.+-]+);base64,/i).optional()
})
const portable=z.object({
  version:z.literal(1),title:z.string().max(120),nodes:z.array(item),edges:z.array(z.object({from:z.string(),to:z.string()})),
  chat:z.array(z.string())
})
export type Card=Omit<z.infer<typeof item>,'data'>&{blob?:Blob}
export type Board={id:string,title:string,modified:number,nodes:Card[],edges:{from:string,to:string}[],chat:string[]}
export type Owner=string|null
export const uid=()=>crypto.randomUUID()
export const mediaUrl=(n:Card)=>n.art?'/studies/'+n.art+'.webp':''
export const models={
  image:studioImageModels.map(m=>({name:m.name,id:m.id})),
  video:videoModels.filter(m=>m.seconds).map(m=>({name:m.name,id:m.name}))
}
export const templates=[
  {name:'Editorial portrait',art:'portrait',text:'Soft window light, a close-up portrait against a neutral backdrop. Slow push in.'},
  {name:'Architectural study',art:'concrete',text:'Hard afternoon light crossing raw concrete. Track along the edge of the shadow.'},
  {name:'Automotive spot',art:'coupe',text:'Follow the car through a bend, low camera, silver reflections, evening light.'}
] as const
export function card(kind:Kind,x:number,y:number,parent=''):Card{
  const [w,h]=({prompt:[310,165],image:[340,340],video:[374,240],media:[310,248],page:[310,207],note:[208,195],
    table:[410,236],voiceover:[330,218],voice:[330,244],translate:[350,304],assistant:[374,364],
    text:[270,90],heart:[110,110],shape:[180,140],ink:[100,100],comment:[235,104]})[kind]
  return {id:uid(),kind,x,y,w,h,parent,text:'',color:kind==='note'?'#ffdf83':kind==='heart'?'#ff769e':kind==='text'?'#ffffff':'#ab8afd',
    model:kind==='image'?'demo':kind==='video'?'Seedance 2.5':undefined}
}
export function fresh(template?:typeof templates[number]):Board{
  const board:Board={id:uid(),title:template?.name??'Untitled',modified:Date.now(),nodes:[],edges:[],chat:[]}
  if(template){
    const ref={...card('media',0,235),art:template.art,text:template.name}
    const prompt={...card('prompt',0,0),text:template.text}
    const image=card('image',400,70),video=card('video',830,120)
    board.nodes=[ref,prompt,image,video]
    board.edges=[{from:ref.id,to:image.id},{from:prompt.id,to:image.id},{from:image.id,to:video.id}]
  }
  return board
}
export function bounds(nodes:Card[]){
  const x=Math.min(...nodes.map(n=>n.x)),y=Math.min(...nodes.map(n=>n.y))
  return {x,y,w:Math.max(...nodes.map(n=>n.x+n.w))-x,h:Math.max(...nodes.map(n=>n.y+n.h))-y}
}
export function related(b:Board,ids:string[],mode:'inputs'|'children'){
  const seen=new Set(ids)
  for(const id of seen){
    if(mode==='children')b.nodes.forEach(n=>{if(n.parent===id)seen.add(n.id)})
    else b.edges.forEach(e=>{if(e.to===id)seen.add(e.from)})
  }
  return seen
}

let connection:Promise<IDBDatabase>|undefined
function database(){
  return connection??=new Promise<IDBDatabase>((resolve,reject)=>{
    const req=indexedDB.open('esquisse.canvas',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('boards')
    req.onsuccess=()=>resolve(req.result)
    req.onerror=()=>reject(req.error)
  })
}
export async function boards(owner:Owner,action?:Board|string,remove=false){
  const db=await database()
  const prefix=JSON.stringify(owner)+':'
  return new Promise<Board[]>((resolve,reject)=>{
    const tx=db.transaction('boards',remove||typeof action==='object'?'readwrite':'readonly')
    const s=tx.objectStore('boards')
    if(typeof action==='object')s.put(action,prefix+action.id)
    if(remove)s.delete(prefix+action)
    const one=typeof action==='string'&&!remove?s.get(prefix+action):null
    const list=!action?s.getAll(IDBKeyRange.bound(prefix,prefix+'\uffff')):null
    tx.oncomplete=()=>resolve(one?.result?[one.result]:(list?.result??[]).sort((a:Board,b:Board)=>b.modified-a.modified))
    tx.onabort=()=>reject(tx.error)
  })
}

function dataURL(blob:Blob){
  return new Promise<string>((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(String(reader.result))
    reader.onerror=()=>reject(reader.error)
    reader.readAsDataURL(blob)
  })
}
export async function download(board:Board){
  const nodes=await Promise.all(board.nodes.map(async({blob,...rest})=>({...rest,data:blob?await dataURL(blob):undefined})))
  const payload=portable.parse({...board,nodes,version:1})
  const link=document.createElement('a')
  link.download=(board.title||'Untitled')+'.canvas.json'
  link.href=URL.createObjectURL(new Blob([JSON.stringify(payload)],{type:'application/json'}))
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
export async function readBoard(file:File){
  const raw=portable.parse(JSON.parse(await file.text()))
  const nodes=await Promise.all(raw.nodes.map(async({data,...n})=>({...n,blob:data?await (await fetch(data)).blob():undefined})))
  const result:Board={...fresh(),title:raw.title,nodes,chat:raw.chat,edges:raw.edges}
  const index=new Map(result.nodes.map(n=>[n.id,n]))
  if(index.size!==nodes.length||nodes.some(n=>n.parent&&(index.get(n.parent)?.kind!=='page'||related(result,[n.id],'children').has(n.parent)))||
    raw.edges.some(e=>!index.has(e.from)||!index.has(e.to)||index.get(e.from)?.parent!==index.get(e.to)?.parent||related(result,[e.from],'inputs').has(e.to)))throw Error('Invalid board')
  return result
}
