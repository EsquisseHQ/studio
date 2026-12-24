import { Label } from '../i18n'
import {useEffect,useRef,useState} from 'react'
import type {Card} from './board'
import {Icon} from '../image/edit/icons'

type Props={node:Card,change:(fields:Partial<Card>,group?:string)=>void}
const blank=[['','',''],['','',''],['','','']]
export function DataTable({node,change}:Props){
  const cells=node.cells??blank
  const cols=cells[0].length
  function update(next:string[][],group?:string){
    change({cells:next,text:next.map(row=>row.join('\t')).join('\n')},group)
  }
  function paste(y:number,x:number,data:string[][],group?:string){
    const w=Math.max(cols,x+Math.max(...data.map(row=>row.length)))
    const h=Math.max(cells.length,y+data.length)
    update(Array.from({length:h},(_,i)=>Array.from({length:w},(_,j)=>data[i-y]?.[j-x]??cells[i]?.[j]??'')),group)
  }
  return <div className="cn-tool cn-table">
    <div><table aria-label="Editable table"><tbody>
      {cells.map((row,i)=><tr key={i}>{row.map((value,j)=><td key={j}>
        <input aria-label={'Row '+(i+1)+' column '+(j+1)} value={value}
          onChange={e=>paste(i,j,[[e.target.value]],node.id+'-'+i+'-'+j)}
          onPaste={e=>{
            const text=e.clipboardData.getData('text/plain').replace(/\r/g,'').replace(/\n$/,'')
            if(!/[\t\n]/.test(text))return
            e.preventDefault();paste(i,j,text.split('\n').map(line=>line.split('\t')))
          }}/>
      </td>)}<td><button title="Remove row" aria-label={'Remove row '+(i+1)} disabled={cells.length===1} onClick={()=>update(cells.filter((_,k)=>k!==i))}><Icon name="minus"/></button></td></tr>)}
      <tr>{cells[0].map((_,j)=><td key={j}><button title="Remove column" aria-label={'Remove column '+(j+1)} disabled={cols===1}
        onClick={()=>update(cells.map(row=>row.filter((_,k)=>k!==j)))}><Icon name="minus"/></button></td>)}</tr>
    </tbody></table></div>
    <footer><button onClick={()=>update([...cells,Array(cols).fill('')])}><Icon name="plus"/><Label text="Row"/></button>
      <button onClick={()=>update(cells.map(row=>[...row,'']))}><Icon name="plus"/><Label text="Column"/></button></footer>
  </div>
}

export function Voiceover({node,change,script}:Props&{script:string}){
  const text=node.text||script
  const [voices,list]=useState<SpeechSynthesisVoice[]>([])
  const [playing,play]=useState(false)
  const [error,warn]=useState('')
  const current=useRef<SpeechSynthesisUtterance|null>(null)
  useEffect(()=>{
    const synth=window.speechSynthesis
    if(!synth)return
    const refresh=()=>list(synth.getVoices().filter(v=>v.localService))
    refresh();synth.addEventListener('voiceschanged',refresh)
    return ()=>{synth.removeEventListener('voiceschanged',refresh);if(current.current)synth.cancel()}
  },[])
  function preview(){
    if(playing){window.speechSynthesis.cancel();play(false);return}
    const line=new SpeechSynthesisUtterance(text)
    line.voice=voices.find(v=>v.voiceURI===node.model)??voices[0]
    line.lang=line.voice.lang
    line.onend=()=>{current.current=null;play(false)}
    line.onerror=e=>{current.current=null;play(false);if(!['interrupted','canceled'].includes(e.error))warn('Preview unavailable')}
    current.current=line;warn('');play(true);window.speechSynthesis.speak(line)
  }
  return <div className="cn-tool">
    <textarea aria-label="Voiceover script" maxLength={2000} value={text} placeholder="Write a script or connect text" onChange={e=>change({text:e.target.value},node.id)}/>
    <select aria-label="Preview voice" disabled={!voices.length} value={node.model??''} onChange={e=>change({model:e.target.value})}>
      {!voices.length&&<option>No local voices · use Audio Studio</option>}
      {voices.map(v=><option key={v.voiceURI} value={v.voiceURI}>{v.name} · {v.lang}</option>)}
    </select>
    {error&&<small>{error}</small>}
    <footer><button disabled={!playing&&(!text.trim()||!voices.length)} onClick={preview}>{playing?'Stop':'Preview'}</button>
      <button disabled={!text.trim()||text.length>2000} onClick={()=>location.assign('/audio?mode=speech#'+new URLSearchParams({canvasScript:text}))}><Label text="Audio Studio"/> <Icon name="arrow"/></button>
      <small>{text.length}/2000</small></footer>
  </div>
}

export function ChangeVoice({node,change,source,output}:Props&{source?:Card,output:(blob:Blob)=>void}){
  const audio=useRef<HTMLAudioElement>(null)
  const input=useRef<HTMLInputElement>(null)
  const [error,warn]=useState('')
  const file=node.blob??source?.blob
  const rate=node.rate??1
  const [busy,lock]=useState(false)
  const latest=useRef(output)
  useEffect(()=>{latest.current=output})
  const job=useRef(0)
  useEffect(()=>{
    lock(false)
    return ()=>{job.current++}
  },[file,rate])
  async function render(){
    if(!file||busy)return
    const request=++job.current
    lock(true);warn('')
    try{
      const {renderVoice}=await import('./render-voice')
      const result=await renderVoice(file,rate)
      if(request===job.current)latest.current(result)
    }catch{if(request===job.current)warn('Cannot render. Try a shorter WAV or MP3 clip.')}
    finally{if(request===job.current)lock(false)}
  }
  useEffect(()=>{
    warn('')
    if(!file)return
    const url=URL.createObjectURL(file)
    const player=audio.current!
    player.src=url
    return ()=>{
      player.pause()
      player.removeAttribute('src')
      player.load()
      URL.revokeObjectURL(url)
    }
  },[file])
  useEffect(()=>{
    const el=audio.current!
    el.preservesPitch=false
    el.defaultPlaybackRate=rate
    el.playbackRate=rate
  },[rate,file])
  return <div className="cn-tool">
    <header><button onClick={()=>input.current?.click()}><Icon name="cloud"/><Label text="Choose audio"/></button>
      <small>{file?node.text||source?.text:'Or connect audio'}</small>
      {node.blob&&<button aria-label="Remove recording" onClick={()=>change({blob:undefined,text:''})}><Icon name="close"/></button>}
    </header>
    <input type="file" ref={input} hidden accept="audio/*" aria-label="Voice recording" onChange={e=>{
      const clip=e.target.files?.[0]
      if(clip?.type.startsWith('audio/'))change({blob:clip,text:clip.name})
      else if(clip)warn('Choose an audio file.')
      e.target.value=''
    }}/>
    <audio ref={audio} controls onError={()=>warn('Unsupported recording')}/>
    <label><Label text="Pitch and speed ·"/> {rate.toFixed(2)}×<input aria-label="Pitch and speed" type="range" min=".5" max="2" step=".05" value={rate}
      onChange={e=>change({rate:Number(e.target.value)},node.id)}/></label>
    <footer><button disabled={busy||!file} onClick={render}>{busy?'Rendering…':'Add WAV to board'}</button>
      {error&&<span>{error}</span>}</footer>
  </div>
}

const languages={en:'English',fr:'French',es:'Spanish',it:'Italian',de:'German',pt:'Portuguese',ja:'Japanese',zh:'Chinese',ko:'Korean',ar:'Arabic'}
type Pair={sourceLanguage:string,targetLanguage:string}
type Engine={translate:(s:string)=>Promise<string>,destroy:()=>void}
type TranslatorAPI={availability:(pair:Pair)=>Promise<string>,create:(pair:Pair)=>Promise<Engine>}
export function Translate({node,change,script}:Props&{script:string}){
  const from=node.source??'en',to=node.target??'fr'
  const original=node.text||script
  const [busy,lock]=useState(false)
  const [message,notify]=useState('')
  const [available,set]=useState(false)
  const api=(window as Window&{Translator?:TranslatorAPI}).Translator
  const latest=useRef({change,original})
  useEffect(()=>{latest.current={change,original}})
  useEffect(()=>{
    let live=true
    set(false)
    if(!api||from===to){notify(from===to?'Choose different languages.':'Local translator unavailable. Enter a translation below.');return}
    notify('Checking local languages…')
    api.availability({sourceLanguage:from,targetLanguage:to}).then(state=>{
      if(!live)return
      set(state!=='unavailable')
      notify(state==='available'?'':state==='unavailable'?'Language pair unavailable. Enter text manually.':'Your browser will download the language pack.')
    }).catch(()=>{if(live)notify('Local translator unavailable. Enter text manually.')})
    return ()=>{live=false}
  },[from,to,api])
  async function run(){
    if(!api)return
    lock(true);notify('')
    let engine:Engine|undefined
    try{
      engine=await api.create({sourceLanguage:from,targetLanguage:to})
      const translation=await engine.translate(original)
      if(latest.current.original===original)latest.current.change({translation})
    }catch{notify('Translation unavailable. Try again or edit below.')}
    finally{engine?.destroy();lock(false)}
  }
  const options=Object.entries(languages).map(([k,v])=><option key={k} value={k}>{v}</option>)
  return <div className="cn-tool">
    <header><select aria-label="Source language" disabled={busy} value={from} onChange={e=>change({source:e.target.value,translation:''})}>{options}</select>
      <button disabled={busy} aria-label="Swap languages" onClick={()=>change({source:to,target:from,text:node.translation||'',translation:original})}>⇄</button>
      <select aria-label="Target language" disabled={busy} value={to} onChange={e=>change({target:e.target.value,translation:''})}>{options}</select></header>
    <textarea aria-label="Source text" disabled={busy} value={original} placeholder="Type or connect a script" onChange={e=>change({text:e.target.value,translation:''},node.id)}/>
    <footer><button disabled={busy||!available||!original.trim()} onClick={run}>{busy?'Translating…':'Translate'}</button>
      {message&&<span>{message}</span>}</footer>
    <textarea aria-label="Translation" disabled={busy} value={node.translation??''} placeholder="Translation" onChange={e=>change({translation:e.target.value},node.id+'-output')}/>
  </div>
}
