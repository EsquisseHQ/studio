import { Label } from '../../i18n'
import {useRef,useState,type ReactNode} from 'react'
import {languages,voiceNames,engines,hdrFormats,isSeed,looks,modelName,modes,palettes,panel,presets,rates,ratios,scenes,toolNames,type Engine,type Settings,type Tool} from '../../../lib/video-edit'
import {FilePreview,VideoIcon} from '../video-media'
import {EffectPicker,EffectReferences,type Cast,type Effect,type EffectSlot} from '../effects/presets'
import {Field,Slider} from './tools'
import type {Clip,Meta} from './clip'

const info:Record<Tool,string[]>={
  voice:['portrait','Transform the speech in your video','Video with speech','Add a clip with audio'],
  translate:['concrete','Dub the original dialogue','Video to translate','Add a clip with speech'],
  relight:['chrome','Adjust light, contrast and atmosphere','Video to relight','Add 1 video'],
  palette:['iris','Restyle the colors of your scene','Video to recolor','Add 1 video'],
  edit:['portrait','Make targeted changes with a prompt','Video to edit','Add 1 video up to 30s'],
  extend:['wave','Generate a continuation','Video to extend','Add 1 video from 2 to 30s'],
  reframe:['concrete','Resize and reposition for any format','Video to reframe','Add 1 video'],
  upscale:['iris','Increase resolution and sharpen details','Video to upscale','Add 1 video up to 20s'],
  background:['portrait','Remove the background or make a mask','Video','Add 1 video'],
  hdr:['chrome','Convert SDR footage to HDR','Video to make HDR','Add 1 SDR video'],
  fps:['coupe','Increase frame rate with interpolation','Video to change FPS','Add 1 video'],
  depth:['concrete','Make a depth map from video','Video for depth map','Add 1 video'],
  effects:['wave','Choose a preset and customize the scene','Video for effects','Add 1 video']
}
const descriptions:Record<Engine,string>={
  voice:'Convert the audio and keep the original video',dubbing:'Dub speech in another language',
  seedance:'Prompt, image and audio references · up to 4K',flash:'Fast edits and extensions · up to 720p',
  local:'Local processing · FFmpeg',flux:'Preserve or creatively enhance details',
  topaz:'Enhance and restore footage with presets',starlight:'Restore natural detail in faces and textures',
  byte:'Scene presets and scaling up to 8K',sam:'Select subjects with a prompt',birefnet:'Automatic subject isolation',
  depth:'Estimate depth per frame',h3:'Expand beyond the frame with AI'
}
export function referenceLabels(files:File[]){
  let image=0,audio=0
  return files.map(f=>f.type.startsWith('audio/')?'@Audio'+(++audio):'@Image'+(++image))
}

export function Menu({label,value,options,choose,details,model=false,children,cover}:{
  cover?:ReactNode,
  label:string,value:string,options?:readonly string[],choose?:(v:string)=>void,model?:boolean,
  details?:Record<string,string>,children?:ReactNode
}){
  const dialog=useRef<HTMLDialogElement>(null)
  const [query,search]=useState('')
  const visible=options?.filter(v=>v.toLowerCase().includes(query.toLowerCase()))
  return <div className="ve-option">
    <button aria-label={label} aria-haspopup="dialog" className={model?'ve-model':''} onClick={e=>{
      const r=e.currentTarget.getBoundingClientRect(),el=dialog.current!
      el.showModal()
      const beside=model&&r.right+el.offsetWidth+28<innerWidth
      el.style.left=Math.max(8,Math.min(innerWidth-el.offsetWidth-8,beside?r.right+14:r.left))+'px'
      el.style.top=Math.max(8,Math.min(innerHeight-el.offsetHeight-8,beside?r.bottom-52:r.bottom+5+el.offsetHeight<innerHeight?r.bottom+5:r.top-el.offsetHeight-5))+'px'
    }}>{cover}{model&&<i><VideoIcon name="box"/></i>}<span>{label}</span><b>{value}</b><VideoIcon name="arrow"/></button>
    <dialog className="ve-pop" ref={dialog} aria-label={label} onClose={()=>search('')} onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}>
      <div>
        {model&&<input autoFocus type="search" aria-label="Search models" placeholder="Search models…" value={query} onChange={e=>search(e.target.value)}
          onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();dialog.current?.close()}}}/>}
        <strong>{model?'All models':label}</strong>
        {visible?.map(v=><button key={v} aria-pressed={v===value} onClick={()=>{choose?.(v);dialog.current?.close()}}>
          {model&&<i><VideoIcon name="box"/></i>}<span>{v}{details?.[v]&&<small>{details[v]}</small>}</span>{v===value&&<VideoIcon name="check"/>}
        </button>)}
        {visible?.length===0&&<p><Label text="No matching models"/></p>}
        {children&&<>{children}<button onClick={()=>dialog.current?.close()}><Label text="Done"/></button></>}
      </div>
    </dialog>
  </div>
}
export function Switch({label,checked,toggle}:{label:string,checked:boolean,toggle:()=>void}){
  return <button className="ve-switch" role="switch" aria-label={label} aria-checked={checked} onClick={toggle}>{label}<i/></button>
}
export function Panel({s,update,clip,meta,seek,files,setFiles,pick,clear,back,reset,draw,cast,setCast,effect,setEffect,dropReference}:{
  s:Settings,update:(value:Partial<Settings>)=>void,clip?:Clip,meta?:Meta,seek:(t:number)=>void,
  files:File[],setFiles:(f:File[])=>void,pick:(k:'video'|'image'|EffectSlot)=>void,clear:()=>void,back?:()=>void,
  reset:()=>void,draw:()=>void,cast:Cast,setCast:(c:Cast)=>void,effect:Effect,setEffect:(v:Effect)=>void,dropReference:(slot:EffectSlot,files:File[])=>void
}){
  const {engine,tool}=s
  const local=engine==='local',seed=isSeed(engine),effects=tool==='effects'&&seed
  const [art,hint,title,limit]=info[tool]
  const duration=meta&&Number.isFinite(meta.duration)?meta.duration:0,end=s.end||duration
  const options=modes[tool]
  const names=options.map(e=>modelName({...s,engine:e}))
  const labels=referenceLabels(files)
  const [mention,setMention]=useState(false)
  const prompt=useRef<HTMLTextAreaElement>(null)
  function insert(text:string){
    const t=prompt.current!
    const start=t.selectionStart,first=s.prompt[start-1]==='@'?start-1:start
    update({prompt:s.prompt.slice(0,first)+text+' '+s.prompt.slice(t.selectionEnd)})
    setMention(false)
    requestAnimationFrame(()=>{t.focus();t.setSelectionRange(first+text.length+1,first+text.length+1)})
  }
  const input=(placeholder:string,optional=false)=><div className="ve-compose">
    <label><Label text="Prompt"/>{optional&&<small><Label text="Optional"/></small>}<textarea aria-label="Prompt" ref={prompt} value={s.prompt} maxLength={2000}
      onChange={e=>{update({prompt:e.target.value});setMention(e.target.value[e.target.selectionStart-1]==='@')}}
      placeholder={placeholder}/></label>
    {seed&&!effects&&<><button aria-label="Mention reference" onClick={()=>setMention(!mention)}>＠</button>
    {mention&&<div>{['@Video1',...labels].map(tag=><button key={tag} onClick={()=>insert(tag)}>{tag}</button>)}</div>}</>}
  </div>
  const quality=(choices:readonly string[],label='Quality')=><Menu label={label} value={s.quality} options={choices} choose={quality=>update({quality})}/>
  const ratio=<Menu label="Aspect ratio" value={s.ratio} options={local?ratios:ratios.slice(0,-1)} choose={ratio=>update({ratio})}/>
  const range=(label:string,inner:string,value:number,min:number,max:number,unit:string,change:(v:number)=>void)=>
    <Menu label={label} value={value+unit}><Slider label={inner} value={value} min={min} max={max} unit={unit} change={change}/></Menu>
  const model=options.length>1&&<Menu model label="Model" value={modelName(s)} options={names}
    details={Object.fromEntries(names.map((v,i)=>[v,descriptions[options[i]]]))}
    choose={v=>{
      const next=options[names.indexOf(v)]
      if(next!==engine)update({...panel(tool,next),prompt:s.prompt,sound:s.sound,extra:s.extra,ratio:s.ratio==='4:5'?'9:16':s.ratio})
    }}/>
  if(effects)return <div className="fx-panel">
    <EffectPicker effect={effect} choose={setEffect}/>
    {model}
    <EffectReferences cast={cast} pick={pick} change={setCast} drop={dropReference}/>
    {input('Describe any changes to your scene',true)}
    <div className="ve-depth-settings">
      {ratio}
      {range('Duration','Total duration',s.extra,4,30,'s',extra=>update({extra}))}
      {quality(engine==='flash'?['480p','720p']:['480p','720p','1080p','4K'])}
      <Switch label="Audio" checked={s.sound} toggle={()=>update({sound:!s.sound})}/>
    </div>
    <details><summary><Label text="Advanced settings"/></summary>
      <Menu label="Bitrate" value={s.bitrate} options={['High','Standard']} choose={bitrate=>update({bitrate})}/>
      <button className="ve-reset" onClick={reset}><Label text="Reset settings"/></button>
    </details>
  </div>
  return <>
    <div className="ve-banner ve-hero" style={{backgroundImage:'linear-gradient(0deg,#07070afa,transparent 95%),url(/studies/'+art+'.webp)'}}>
      {back&&<button onClick={back}><VideoIcon name="arrow"/><Label text="All tools"/></button>}
      <h1>{toolNames[tool]}</h1><span>{hint}</span>
    </div>
    <div className="ve-fields">
      {model}
      {tool==='edit'&&seed&&<div className="ve-segments" role="tablist" aria-label="Edit method">
        <button role="tab" aria-selected="true" onClick={()=>prompt.current?.focus()}><Label text="Prompt"/></button>
        <button role="tab" aria-selected="false" onClick={draw}><Label text="Draw"/></button>
      </div>}
      <div className="ve-pick">
        <button aria-label={'Choose '+title} onClick={()=>pick('video')}>
          {clip?<><video key={clip.id} muted playsInline src={clip.url} preload="metadata"/><b>{clip.name}</b><small><Label text="Replace video"/>{duration?' · '+duration+'s':''}</small></>:
            <><i><VideoIcon name="camera"/></i><b>{title}</b><small>{local?'Add 1 video up to 150 MB':engine==='flux'||seed?limit:'Add 1 video up to 32 MB'}</small></>}
        </button>
        {clip&&<button aria-label="Remove video" onClick={clear}><VideoIcon name="close"/></button>}
      </div>
      {tool==='translate'&&<>
        <Menu label="Source language" value={s.from} options={['Auto',...Object.keys(languages)]} choose={from=>update({from})}/>
        <Menu label="Target language" value={s.language} options={Object.keys(languages)} choose={language=>update({language})}/>
        <Menu label="Speakers" value={s.speakers?String(s.speakers):'Auto'} options={['Auto',...Array.from({length:10},(_,i)=>String(i+1))]} choose={v=>update({speakers:Number(v)||0})}/>
        <p><Label text="Dub speech in the selected language. A video with dialogue is required."/></p>
      </>}
      {tool==='voice'&&(local?<><Slider label="Pitch" value={s.pitch} min={-12} max={12} unit=" st" change={pitch=>update({pitch})}/>
        <p><Label text="Shifts the entire audio track without changing the speed."/></p></>:<>
        <Menu label="Voice" value={s.voice} options={voiceNames} choose={voice=>update({voice})}/>
        <Slider label="Stability" value={s.stability} change={stability=>update({stability})}/>
        <Switch label="Remove background noise" checked={s.denoise} toggle={()=>update({denoise:!s.denoise})}/>
        <p><Label text="Only the audio track goes to fal. The returned voice replaces the full soundtrack."/></p>
      </>)}
      {seed&&!effects&&<>
        <div className="ve-pick ve-refpick"><button aria-label="Add elements or references" onClick={()=>pick('image')}>
          <em><Label text="Optional"/></em><i><VideoIcon name="photo"/><VideoIcon name="audio"/></i><b><Label text="References"/></b>
          <small>{engine==='flash'?'Up to 10 images and 5 audio files':'Up to 30 images and 10 audio files'}</small></button></div>
        {files.length>0&&<div className="ve-refrow">{files.map((f,i)=><button key={i} title={'Remove '+labels[i]} onClick={()=>setFiles(files.filter((_,j)=>i!==j))}>
          <FilePreview file={f}/>{labels[i]} ×</button>)}</div>}
        {tool==='extend'&&<><Menu label="Direction" value={s.direction} options={['Sequel','Prequel']} choose={direction=>update({direction})}
          details={{Sequel:'Continue after the end',Prequel:'Build before the start using the source as reference'}}/>
          {s.direction==='Prequel'&&<p><Label text="Uses reference generation. The final frame may differ from the start of the source."/></p>}</>}
        {input(tool!=='extend'?'Describe your changes. Mention a reference using @':s.direction==='Sequel'?'Describe what happens next…':'Describe what happens before the first frame…')}
      </>}
      {seed&&<>
        {tool==='extend'&&range('Duration','Total duration',s.extra,4,30,'s',extra=>update({extra}))}
        {quality(engine==='flash'?['480p','720p']:['480p','720p','1080p','4K'])}
        <Menu label="Bitrate" value={s.bitrate} options={['High','Standard']} choose={bitrate=>update({bitrate})} details={{High:'Less compression · larger file',Standard:'More compression · smaller file'}}/>
        <Switch label="Audio" checked={s.sound} toggle={()=>update({sound:!s.sound})}/>
      </>}
      {local&&tool==='edit'&&duration>0&&<>
        <Slider label="Start" unit="s" step={.01} max={Math.max(0,end-.1)} value={s.start} change={start=>{update({start});seek(start)}}/>
        <Slider label="End" unit="s" step={.01} min={s.start+.1} max={duration} value={end} change={end=>{update({end});seek(end)}}/>
      </>}
      {local&&['edit','effects','palette','relight'].includes(tool)&&<>
        {tool==='palette'||tool==='relight'?<div className="ve-grades">{looks.slice(0,6).map(look=>
          <button key={look} data-grade={look} aria-pressed={s.look===look} onClick={()=>update({look})}><i/>{look}</button>)}</div>:
          <Menu label="Look" value={s.look} options={looks} choose={look=>update({look})}/>}
        {tool==='relight'&&<p><Label text="Adjust global light locally. Choose Seedance for directional or scene-specific lighting."/></p>}
        <Slider label="Brightness" min={-100} value={s.brightness} change={brightness=>update({brightness})}/>
        <Slider label="Contrast" max={200} value={s.contrast} change={contrast=>update({contrast})}/>
        <Slider label="Saturation" max={200} value={s.saturation} change={saturation=>update({saturation})}/>
      </>}
      {local&&tool==='extend'&&<>
        <Menu label="Continuation" value={s.extension} options={['Hold last frame','Loop clip']} choose={extension=>update({extension})}/>
        {range('Duration','Extra time',s.extra,1,30,'s',extra=>update({extra}))}
      </>}
      {tool==='reframe'&&<>{ratio}{local?<><Menu label="Quality" value={s.resolution} options={['Auto','480p','720p','1080p']} choose={resolution=>update({resolution})}/>
        <Slider label="Horizontal" value={s.x} change={x=>update({x})}/>
        <Slider label="Vertical" value={s.y} change={y=>update({y})}/></>:<>{quality(['480p','768p','1080p'])}{input('Describe the surroundings to fill in',true)}</>}</>}
      {tool==='upscale'&&<>
        {engine==='byte'&&<Menu label="Model version" value={s.tier} options={['Fast','Standard','Pro']} choose={tier=>update({tier})} details={{Pro:'Premium rate · check pricing before sending'}}/>}
        {engine==='flux'?<>
          <div className="ve-depth-settings">
            {quality(['2K','4K'],'Resolution')}
            <Menu label="Creativity" value={s.creativity} options={['Precise','Creative']} choose={creativity=>update({creativity})}/>
          </div>
          {input('Describe details to preserve or enhance',true)}
        </>:quality(local?['720p','1080p','1440p','2160p']:engine==='byte'?['1080p','2K','4K','6K','8K']:['720p','1080p','2K','4K'],'Resolution')}
        {engine==='topaz'&&<Menu label="Preset" value={s.preset} options={presets} choose={preset=>update({preset})}/>}
        {!local&&engine!=='flux'&&<Menu label="Frame rate" value={s.outputFps?s.outputFps+' FPS':'Original'} options={[...engine==='byte'?[]:['Original'],'24 FPS','30 FPS','60 FPS']} choose={v=>update({outputFps:parseInt(v)||0})}/>}
        {engine==='byte'&&<Menu label="Preset" value={s.scene} options={scenes} choose={scene=>update({scene})}/>}
      </>}
      {tool==='background'&&<>
        {engine==='sam'?input('Describe the subjects to keep, e.g. person, car'):local?<>
          <Field label="Key color"><input type="color" value={s.color} onChange={e=>update({color:e.target.value})}/></Field>
          <Slider label="Tolerance" min={1} value={s.tolerance} change={tolerance=>update({tolerance})}/>
          <Slider label="Feather" value={s.softness} change={softness=>update({softness})}/>
        </>:<Menu label="Subject" value={s.subject} options={['General Use (Light)','Portrait','Matting']} choose={subject=>update({subject})}/>}
        <fieldset><legend><Label text="Output format"/></legend>{['Cutout video','Alpha mask'].map((v,i)=>
          <label key={v}><input type="radio" name="mask" checked={s.mask===!!i} onChange={()=>update({mask:!!i})}/>{v}</label>)}</fieldset>
      </>}
      {tool==='hdr'&&<><Menu label="Output format" value={s.format} options={hdrFormats} choose={format=>update({format})}
        details={{'H.265 10-bit':'HEVC · compact MP4','ProRes 10-bit':'Editing master · large MOV','EXR 16-bit':'Linear frames · ZIP up to 160 MB · no audio'}}/>
        {s.format==='EXR 16-bit'?<p><Label text="Linear half-float frames · ZIP up to 160 MB. Trim long clips first."/></p>:<Slider label="Reference white" unit=" nits" min={100} max={1000} step={10} value={s.nits} change={nits=>update({nits})}/>}</>}
      {tool==='fps'&&<>
        <Menu label="Frame rate" value={s.fps+' FPS'} options={rates.map(f=>f+' FPS')} choose={v=>update({fps:parseInt(v)})}/>
        <Menu label="Interpolation" value={s.interpolation} options={['Blend','Motion estimation']} choose={interpolation=>update({interpolation})}/>
      </>}
      {tool==='depth'&&<>
        <fieldset className="ve-palettes"><legend><Label text="Color map"/></legend>{palettes.map(v=>
          <label key={v}><input type="radio" name="palette" checked={s.palette===v} onChange={()=>update({palette:v})}/><MapPreview name={v}/>{v}</label>)}</fieldset>
        <div className="ve-depth-settings">
          <Menu label="Resolution" value={s.resolution} options={['Auto','360p','480p','720p','1080p']} choose={resolution=>update({resolution})}/>
          {range('Max frames','Frames to process',s.frames,1,1800,'',frames=>update({frames}))}
          <Switch label="Side by side" checked={s.side} toggle={()=>update({side:!s.side})}/>
          <Menu label="Model" value={s.size} options={['VDA-Small','VDA-Base','VDA-Large']} choose={size=>update({size})}/>
        </div>
      </>}
      {local&&tool!=='voice'&&s.format!=='EXR 16-bit'&&<Switch label="Keep audio" checked={s.sound} toggle={()=>update({sound:!s.sound})}/>}
      <button className="ve-reset" onClick={reset}><Label text="Reset settings"/></button>
    </div>
  </>
}

const colors={
  grayscale:['#0b0b0c','#29292b','#59595b','#969699','#eeeef0'],
  turbo:['#291356','#2658bb','#13c9cc','#cde845','#ff6028'],
  inferno:['#110832','#482073','#ae305d','#f37224','#fff2ab'],
  magma:['#120d36','#462182','#b13988','#ff7781','#fff1bb'],
  viridis:['#481052','#424184','#237f8a','#68cb63','#fff05b']
}
function MapPreview({name}:{name:typeof palettes[number]}){
  const c=colors[name]
  return <svg viewBox="0 0 96 64" aria-hidden="true">
    <rect width="96" height="64" fill={c[0]}/>
    <circle cx="68" cy="21" r="13" fill={c[1]}/>
    <path d="M0 24 11 14 23 25 36 18 61 34 85 22 96 28V64H0" fill={c[1]}/>
    <path d="M0 32 19 24 46 37 63 32 79 38 96 33V64H0" fill={c[2]}/>
    <path d="M0 37Q36 54 96 39V64H0" fill={c[3]}/>
    <path d="M26 64 28 45Q28 40 36 38L42 35V31Q36 26 38 15Q39 7 47 7Q56 7 56 18Q57 28 52 31L53 36L64 40Q68 42 70 64Z" fill={c[4]}/>
  </svg>
}
