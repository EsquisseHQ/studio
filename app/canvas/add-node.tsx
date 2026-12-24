import { Label } from '../i18n'
import {useId,useRef,useState} from 'react'
import type {Kind} from './board'
import {Icon} from '../image/edit/icons'

const sections=[
  {name:'Prompt',tone:'purple',items:[
    ['prompt','Prompt','description instruction brief','M3 4h18v13H9l-6 4zM8 9h8m-8 4h5']
  ]},
  {name:'References',tone:'green',items:[
    ['upload','Upload','local media file import fichiers ordinateur','M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6'],
    ['media','Assets','media library generations bibliothèque favoris','M3 19V5h7l2 3h9v3M3 19l3-8h16l-3 8z']
  ]},
  {name:'Image',tone:'cyan',items:[
    ['image','Image Generator','models modèles photo picture génération','M3 4h18v16H3zM3 15l5-5 5 5 3-3 5 5M16 8h.1']
  ]},
  {name:'Video',tone:'blue',items:[
    ['video','Video Generator','models modèles film motion vidéo','M3 6h12v12H3zM15 10l6-4v12l-6-4']
  ]},
  {name:'Audio',tone:'pink',items:[
    ['voiceover','Voiceover','speech narration tts voice over voix','M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4'],
    ['voice','Change Voice','pitch speed voice changer recording voix','M2 12h3l3-8 4 16 4-16 3 8h3M3 12l5 4 4-8 4 8 5-4'],
    ['translate','Translate','translation language traduction script','M2 6h12M8 3v3M4 9l8 8M12 6q-1 7-10 12m11 3 4-11 5 11m-7-4h5']
  ]},
  {name:'Utilities',tone:'lime',items:[
    ['assistant','LLM Assistant','chat ai aide ia openrouter','M10 3Q10 12 19 12Q10 12 10 21Q10 12 1 12Q10 12 10 3Z M19 2v6m-3-3h6'],
    ['text','Text','type texte','M4 8V4h16v4m-8-4v16m-4 0h8'],
    ['note','Sticky Note','post it mémo','M4 4h16v10l-6 6H4zM14 20v-6h6']
  ]}
] as const
const normalize=(s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')

type Action=Kind|'upload'
export function AddNode({add,close}:{add:(k:Action)=>void,close:()=>void}){
  const [query,filter]=useState('')
  const [highlight,focus]=useState<Action>()
  const id=useId()
  const list=useRef<HTMLDivElement>(null)
  const words=normalize(query).trim().split(/\s+/)
  const groups=sections.map(g=>({...g,items:g.items.filter(([,label,terms])=>
    words.every(word=>normalize(g.name+' '+label+' '+terms).includes(word))
  )}))
  const matches=groups.flatMap(g=>g.items.map(([kind])=>kind))
  const current=highlight??matches[0]
  return <section className="ce-pop ce-add" aria-label="Add node">
    <label><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
      <input type="search" autoFocus role="combobox" aria-label="Search nodes" aria-controls={id} aria-expanded="true"
        aria-activedescendant={current?id+current:undefined} placeholder="Search nodes" value={query} onChange={e=>{
          filter(e.target.value);focus(undefined);list.current!.scrollTop=0
        }} onKeyDown={e=>{
          if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return}
          if(!matches.length)return
          if(e.key==='Enter'&&!e.nativeEvent.isComposing){e.preventDefault();add(current)}
          if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)&&(!query||e.key.startsWith('Arrow'))){
            e.preventDefault()
            const index=matches.findIndex(k=>k===current)
            const next=e.key==='Home'?matches[0]:e.key==='End'?matches[matches.length-1]:matches[(index+(e.key==='ArrowDown'?1:-1)+matches.length)%matches.length]
            focus(next);document.getElementById(id+next)?.scrollIntoView({block:'nearest'})
          }
        }}/>
      {query&&<button aria-label="Clear search" onClick={e=>{filter('');focus(undefined);list.current!.scrollTop=0;e.currentTarget.parentElement!.querySelector('input')?.focus()}}><Icon name="close"/></button>}
    </label>
    <div role="listbox" aria-label="Nodes" id={id} ref={list}>
      {groups.map(g=>g.items.length>0&&<div role="group" aria-label={g.name} key={g.name} className={'cn-'+g.tone}>
        {g.name!=='Prompt'&&<h3>{g.name}</h3>}
        {g.items.map(([kind,label,,path])=><button type="button" key={kind} id={id+kind} role="option" aria-selected={current===kind}
          tabIndex={-1} onPointerMove={()=>focus(kind)} onMouseDown={e=>e.preventDefault()} onClick={()=>add(kind)}>
          <span><svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"><path d={path}/></svg></span>
          {label}
          {kind==='prompt'&&<kbd aria-hidden="true">↵</kbd>}
        </button>)}
      </div>)}
      {!matches.length&&<p><Label text="No nodes found"/></p>}
    </div>
  </section>
}
