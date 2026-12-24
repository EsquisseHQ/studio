import { Label } from '../i18n'
import {AudioIcon} from './marks'
import {useEffect,useRef,useState} from 'react'
import {VideoIcon} from '../video/video-media'

async function wav(blob:Blob){
  const context=new AudioContext({sampleRate:24000})
  try{
    const audio=await context.decodeAudioData(await blob.arrayBuffer())
    const samples=audio.getChannelData(0).subarray(0,120*24000)
    const raw=new ArrayBuffer(44+samples.length*2)
    const data=new DataView(raw)
    const tag=(i:number,s:string)=>new Uint8Array(raw,i,s.length).set(new TextEncoder().encode(s))
    tag(0,'RIFF');data.setUint32(4,raw.byteLength-8,true);tag(8,'WAVEfmt ')
    data.setUint32(16,16,true);data.setUint16(20,1,true);data.setUint16(22,1,true)
    data.setUint32(24,24000,true);data.setUint32(28,48000,true)
    data.setUint16(32,2,true);data.setUint16(34,16,true);tag(36,'data')
    data.setUint32(40,raw.byteLength-44,true)
    samples.forEach((v,i)=>data.setInt16(44+2*i,Math.max(-1,Math.min(1,v))*32767,true))
    return new File([raw],'recording.wav',{type:'audio/wav'})
  }finally{await context.close()}
}

export function CustomVoice({close,save}:{close:()=>void;save:(file:File)=>void}){
  const dialog=useRef<HTMLDialogElement>(null)
  const input=useRef<HTMLInputElement>(null)
  const recorder=useRef<MediaRecorder|null>(null)
  const [name,setName]=useState('')
  const [file,setFile]=useState<File>()
  const [url,setUrl]=useState('')
  const [error,warn]=useState('')
  const [waiting,wait]=useState(false)
  const [time,tick]=useState<number>()
  useEffect(()=>{
    dialog.current?.showModal()
    return ()=>{recorder.current?.stream.getTracks().forEach(t=>t.stop())}
  },[])
  useEffect(()=>{
    if(!file)return
    const src=URL.createObjectURL(file)
    setUrl(src)
    return ()=>URL.revokeObjectURL(src)
  },[file])
  function attach(f?:File){
    if(!f)return
    if(!['audio/wav','audio/x-wav','audio/mp3','audio/mpeg'].includes(f.type)||!f.size||f.size>11000000){
      setFile(undefined);warn('Choose a WAV or MP3 up to 11 MB.');return
    }
    warn('');setFile(f)
  }
  async function record(){
    if(recorder.current?.state==='recording'){recorder.current.stop();return}
    wait(true);warn('')
    let stream:MediaStream|undefined
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:true})
      if(!dialog.current?.open){stream.getTracks().forEach(t=>t.stop());return}
      const mic=new MediaRecorder(stream)
      recorder.current=mic
      const chunks:Blob[]=[]
      mic.ondataavailable=e=>chunks.push(e.data)
      mic.start()
      setFile(undefined);tick(0)
      let seconds=0
      const timer=setInterval(()=>{tick(++seconds);if(seconds>=120&&mic.state==='recording')mic.stop()},1000)
      mic.onstop=async()=>{
        clearInterval(timer);mic.stream.getTracks().forEach(t=>t.stop());tick(undefined)
        if(!dialog.current?.open)return
        wait(true)
        try{attach(await wav(new Blob(chunks,{type:mic.mimeType})))}
        catch{warn('Record a longer sample or upload a file.')}
        finally{wait(false)}
      }
    }catch{stream?.getTracks().forEach(t=>t.stop());warn('Microphone unavailable. Check your browser permissions or upload a file.')}
    finally{wait(false)}
  }
  return <dialog ref={dialog} className="hf-clone" aria-label="Create new voice" onCancel={close}>
    <header><Label text="Create new voice"/><button aria-label="Close" type="button" onClick={close}><VideoIcon name="close"/></button></header>
    <div><label><Label text="Voice name"/><input placeholder="Name your voice" maxLength={70} value={name} onChange={e=>setName(e.target.value)}/></label>
    <input hidden ref={input} type="file" accept=".wav,.mp3" aria-label="Upload reference voice" onChange={e=>{attach(e.target.files?.[0]);e.target.value=''}}/>
    <section className="hf-record">
      <button type="button" disabled={waiting||time!==undefined} onClick={()=>input.current?.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(!waiting&&time===undefined)attach(e.dataTransfer.files[0])}}>
        <AudioIcon name="upload"/><strong><Label text="Upload a file or drag and drop here"/></strong><small><Label text="Audio: MP3, WAV up to 11MB"/></small>
      </button>
      <div><button type="button" disabled={waiting} onClick={record}><AudioIcon name={time===undefined?'record':'stop'}/>{time===undefined?'Start Recording':'Stop Recording · '+time+'s'}</button>
        <strong><Label text="Create your own voice"/></strong><small><Label text="Record up to 2 minutes of clear speech."/></small>
      </div>
    </section>
    {file&&url&&<audio controls src={url}/>}
    {error&&<p role="alert">{error}</p>}
    <section><strong><Label text="Sample text"/></strong>
      <p><Label text="The train came early today. By the time I reached the platform, the doors had closed and the last carriage was disappearing around the bend."/></p>
      <p><Label text="For a moment I just stood there. Then I noticed a little café across the street, with fresh bread in the window and music drifting out of the doorway."/></p>
      <p><Label text="When was the last time I had a whole hour to myself? I smiled, crossed the road and ordered breakfast."/></p>
    </section></div>
    <div className="hf-buttons"><button type="button" onClick={close}><Label text="Cancel"/></button>
    <button type="button" disabled={!name.trim()||!file||waiting||time!==undefined} onClick={()=>file&&save(new File([file],name.trim()+(/wav/.test(file.type)?'.wav':'.mp3'),{type:file.type}))}><Label text="Save voice"/></button></div>
  </dialog>
}
