import { Label } from '../i18n'
import {AudioIcon} from './marks'
import { useStudioProvider } from '../studio-provider'
import {useEffect,useRef,useState} from 'react'
import {panel,describe} from '../../lib/video-edit'
import {speechDefaults} from '../../lib/speech'
import {mixes,type DubModel,type Track} from '../../lib/audio-studio'
import {measureAudio,modeNames,voiceLibrary,type AudioJob,type AudioMode,type Take} from './speech-takes'
import {TranslateControls} from './translate-controls'
import {SoundControls,type SoundDraft} from './sound-controls'
import {VoicePicker} from './voice-picker'
import {MediaPicker,accepted} from './media-picker'

type Props={owner:string|null;storageError:string;mode:AudioMode;takes:Take[];restore?:AudioJob;save:(take:Take)=>void}
export function AudioTools({mode,takes,restore,save,owner,storageError}:Props){
  const provider=useStudioProvider('audio',1,{operation:mode})
  const [voice,setVoice]=useState(()=>({...panel('voice'),voice:''}))
  const [reference,setReference]=useState<File>()
  const [voices,setVoices]=useState<File[]>([])
  const [uploads,setUploads]=useState<File[]>([])
  const [dub,setDub]=useState(()=>({...panel('translate'),language:'English'}))
  const [model,setModel]=useState<DubModel>('ElevenLabs')
  const [sync,setSync]=useState(false)
  const [sound,setSound]=useState<SoundDraft>({text:'',effects:2,music:0,mix:'separate'})
  const [file,setFile]=useState<File>()
  const [clip,setClip]=useState<File>()
  const [busy,lock]=useState(false)
  const [error,warn]=useState('')
  const dialog=useRef<HTMLDialogElement>(null)
  const pending=useRef<AbortController|null>(null)
  useEffect(()=>{
    voiceLibrary(owner).then(setVoices).catch(()=>warn('Local voice storage unavailable.'))
    return ()=>pending.current?.abort()
  },[owner])
  useEffect(()=>{dialog.current?.close();warn('')},[mode])
  useEffect(()=>{
    if(!restore)return
    if(restore.mode==='sfx'){
      setClip(restore.file)
      setSound({text:restore.text,effects:restore.effects??2,music:restore.music??0,mix:restore.mix??'separate'})
    }else{
      setFile(restore.file)
      if(restore.mode==='voice'){setVoice(restore.params);setReference(restore.reference)}
      else{
        setModel(restore.dubModel??'ElevenLabs')
        setDub({...restore.params,from:'Auto',speakers:0,language:restore.params.language==='Mandarin'?'Chinese':restore.params.language})
      }
    }
    warn('')
  },[restore])
  if(mode==='speech')return null
  const sfx=mode==='sfx'
  const source=sfx?clip:file
  const translate=mode==='translate'
  const custom=mode==='voice'?reference:undefined
  const lipSync=translate&&!!file?.type.startsWith('video/')&&sync
  const engine=translate?model:sfx?'Mirelo SFX 2.0':custom?'Chatterbox Speech to Speech':'ElevenLabs Voice Changer'
  const job:AudioJob|undefined=sfx?clip&&{...sound,mode,file:clip}
    :file&&{mode,params:translate?dub:voice,file,reference:custom,lipSync,dubModel:translate?model:undefined}
  const description=sfx?sound.text.trim()||'Soundtrack':translate?dub.language:custom?custom.name:describe(voice)
  function choose(f?:File){
    const movie=sfx||translate&&model==='Seed Audio 1.5'
    if(f&&(!accepted.includes(f.type)||!f.size||f.size>32*1024*1024||movie&&!f.type.startsWith('video/'))){
      warn('Choose a supported '+(movie?'video':'recording')+' up to 32 MB.');return
    }
    if(f)setUploads(prev=>[f,...prev.filter(p=>p.name!==f.name||p.size!==f.size)])
    if(sfx)setClip(f);else setFile(f)
    warn('');setSync(false)
  }
  async function render(job:AudioJob){
    if(provider.preview)return
    if(pending.current||!job.file)return
    const controller=new AbortController()
    pending.current=controller;lock(true);warn('')
    try{
      const body=new FormData()
      body.set('confirm','fal');body.set('video',job.file)
      if(job.mode==='sfx'){
        body.set('settings',JSON.stringify({tool:'sfx',engine:'mirelo',...sound}))
      }else{
        if(job.reference)body.set('reference',job.reference)
        if(job.lipSync)body.set('lipSync','confirm-sync-v2')
        body.set('settings',JSON.stringify(job.mode==='translate'&&model==='Seed Audio 1.5'?
          {tool:'translate',engine:'seed-translation',language:dub.language}:
          job.mode==='translate'&&dub.language==='Chinese'?{...dub,language:'Mandarin'}:job.params))
      }
      const response=await fetch('/api/video/edit',{method:'POST',headers:{'X-Esquisse-Client':'studio'},body,signal:controller.signal})
      if(!response.ok)throw Error((await response.json()).error||'Generation failed.')
      const tracks:Track[]=[]
      let audio:Blob
      if(job.mode==='sfx'&&response.headers.get('content-type')?.includes('multipart/form-data')){
        const parts=await response.formData()
        parts.forEach((v,name)=>{if(v instanceof File)tracks.push({name,blob:v})})
        if(!tracks.length)throw Error('Missing soundtrack. Check fal history before retrying.')
        if(parts.get('warning'))warn(String(parts.get('warning')))
        audio=job.file
      }else audio=await response.blob()
      if(!audio.size||!(/^(audio|video)\//.test(audio.type)))throw Error('No playable result received. Check fal history before retrying.')
      const empty={duration:0,peaks:[]}
      const waveform=audio.type.startsWith('video/')?empty:await measureAudio(audio).catch(()=>empty)
      const incomplete=response.headers.get('X-Esquisse-Sync')==='incomplete'
      if(incomplete)warn('Dub saved without lip sync. Check fal history before retrying.')
      if(!controller.signal.aborted)save({id:crypto.randomUUID(),date:new Date().toISOString(),tracks,
        job:incomplete&&job.mode==='translate'?{...job,lipSync:false}:job,
        script:description,notes:'',references:[],settings:{...speechDefaults,format:audio.type.includes('wav')?'wav':'mp3'},audio,...waveform})
    }catch(e){if(!controller.signal.aborted)warn(e instanceof Error?e.message:'Check fal history before retrying.')}
    finally{pending.current=null;lock(false)}
  }
  return <>
    <div className="sp-fields sp-tools" inert={busy}>
      {mode==='voice'&&<VoicePicker name={voice.voice} reference={reference} voices={voices} add={f=>{
        setVoices(prev=>[f,...prev.filter(v=>v.name!==f.name)])
        voiceLibrary(owner,f).catch(()=>warn('This voice is available for this session only.'))
      }} choose={(name,ref)=>{setVoice({...voice,voice:name});setReference(ref);warn('')}}/>}
      <MediaPicker mode={mode} uploads={uploads} file={source} choose={choose} takes={takes}/>
      {translate&&<TranslateControls language={dub.language} model={model} change={(m,language)=>{
        setModel(m);setDub({...dub,language});warn('')
      }}/>}
      {sfx&&<SoundControls sound={sound} change={setSound}/>}
    </div>
    <footer>{(error||storageError)&&<p role="alert">{error||storageError}</p>}
      {provider.picker({busy,price:'via fal'})}
      {provider.preview ? provider.simulate('audio-simulation',{blocked:busy||!job||sfx&&!sound.effects&&!sound.music||mode==='voice'&&!voice.voice}) : <button type="button" disabled={busy||!job||sfx&&!sound.effects&&!sound.music||mode==='voice'&&!voice.voice} onClick={()=>{
        if(translate&&model==='Seed Audio 1.5'&&!file?.type.startsWith('video/'))return warn('Seed Audio 1.5 requires a video.')
        setSync(false);dialog.current?.showModal()
      }}><AudioIcon name="generate"/>{busy?'Generating…':'Generate'}</button>}
    </footer>
    <dialog ref={dialog} className="sp-review" aria-label="Review audio request">
      <h2>{modeNames[mode]}</h2><p>{engine} · {source?.name}</p><p>{description}</p>
      {sfx&&<><p>{sound.effects} <Label text="SFX ·"/> {sound.music} <Label text="music ·"/> {mixes[sound.mix][0]}</p>
        <p><Label text="Each variation is billed separately."/> {sound.mix==='effects'&&'Mirelo returns separate soundtrack variations. '}{!!sound.music&&'Sonilo generates the music. '}<Label text="The video is uploaded to fal storage."/></p></>}
      {translate&&model==='Seed Audio 1.5'&&<p><Label text="Use a 4–360 second MP4 or MOV with English or Chinese speech."/></p>}
      {translate&&file?.type.startsWith('video/')&&<label className="sp-remember"><Label text="Lip sync · additional paid step"/><input type="checkbox" checked={sync} onChange={e=>setSync(e.target.checked)}/></label>}
      <p>{lipSync?'Two paid requests to fal for dubbing and lip sync.':'The connected fal account will be billed at the provider’s rate.'}</p>
      <div><button type="button" onClick={()=>dialog.current?.close()}><Label text="Cancel"/></button>
      <button type="button" onClick={()=>{dialog.current?.close();if(job)void render(job)}}>{lipSync?'Send 2 paid requests':sfx?'Send paid project':'Send paid request'}</button></div>
    </dialog>
  </>
}
