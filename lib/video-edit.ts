export const languages={English:'en',French:'fr',Spanish:'es',German:'de',Italian:'it',Portuguese:'pt',Japanese:'ja',Korean:'ko',Mandarin:'zh',Hindi:'hi',Arabic:'ar',Polish:'pl',Russian:'ru',Turkish:'tr',Indonesian:'id',Filipino:'fil',Swedish:'sv',Finnish:'fi'} as const
export const voiceNames=['Aria','Rachel','Brian','Sarah','Roger','Laura','Charlie','George','Alice','Bill'] as const
export const quickActions={translate:'Translate',voice:'Change Voice',palette:'Change Color Palette',relight:'Relight'} as const
export type QuickAction=keyof typeof quickActions
export const toolNames={
  ...quickActions,
  edit:'Edit Video',extend:'Extend Video',reframe:'Reframe',upscale:'Upscale',
  background:'Remove Background',hdr:'SDR to HDR',fps:'FPS Boost',depth:'Depth Map',effects:'Effects'
} as const
export type Tool=keyof typeof toolNames
export const looks=['Original','Cinema','Noir','Amber','Cool','Vivid','Soft focus','Mirror'] as const
export const ratios=['9:16','3:4','1:1','4:3','16:9','21:9','4:5'] as const
export const palettes=['grayscale','turbo','inferno','magma','viridis'] as const
export const hdrFormats=['H.265 10-bit','ProRes 10-bit','EXR 16-bit'] as const
export const rates=[24,30,48,60,90,120] as const
export const presets=['Starlight Precise 2.5','Proteus','Artemis HQ','Artemis MQ','Artemis LQ','Gaia HQ','Gaia CG','Gaia 2','Nyx','Nyx Fast','Starlight HQ','Starlight Fast 2'] as const
export const scenes=['Common','UGC','Short series','AIGC','Old film'] as const
export const engines={
  dubbing:'ElevenLabs Dubbing',voice:'ElevenLabs Voice Changer',
  flash:'Seedance 2.5 Flash',sam:'SAM 3',flux:'FLUX.3 Upscale',byte:'ByteDance Upscale',
  topaz:'Topaz Video',starlight:'Topaz Starlight Precise',h3:'H3 Max Reframe',
  local:'FFmpeg',seedance:'Seedance 2.5',depth:'Video Depth Anything',birefnet:'BiRefNet'
}
export type Engine=keyof typeof engines
export function settings(tool:Tool){
  return {
    tool,engine:(tool==='depth'?'depth':'local') as Engine,start:0,end:0,sound:true,
    look:tool==='effects'?'Cinema':'Original',brightness:0,contrast:100,saturation:100,
    ratio:'9:16',x:50,y:50,extra:5,extension:'Hold last frame',fps:60,interpolation:'Blend',
    color:'#00ff00',tolerance:20,softness:8,nits:400,palette:'grayscale',size:'VDA-Base',
    bitrate:'High',direction:'Sequel',mask:false,frames:1800,side:false,format:'H.265 10-bit',resolution:'Auto',
    creativity:'Precise',preset:'Starlight Precise 2.5',outputFps:0,tier:'Standard',scene:'Common',
    language:'French',from:'Auto',speakers:0,voice:'Aria',stability:50,denoise:false,pitch:-3,
    prompt:'',quality:'720p',subject:'General Use (Light)'
  }
}
export type Settings=ReturnType<typeof settings>
export const modes:Record<Tool,Engine[]>={
  translate:['dubbing'],voice:['voice','local'],palette:['local','seedance'],relight:['local','seedance'],
  edit:['seedance','flash','local'],extend:['seedance','flash','local'],upscale:['flux','starlight','byte','topaz','local'],
  background:['sam','birefnet','local'],depth:['depth'],reframe:['local','h3'],hdr:['local'],fps:['local'],effects:['seedance','flash','local']
}
export function panel(tool:Tool,engine=modes[tool][0]):Settings{
  const s=settings(tool)
  if(tool==='palette')s.look='Cinema'
  if(tool==='relight'){s.brightness=10;s.contrast=105}
  if(engine==='seedance'||engine==='byte')s.quality='1080p'
  if(tool==='effects'&&engine!=='local'){s.extra=8;s.ratio='16:9'}
  if(engine==='h3')s.quality='768p'
  if(engine==='flux'||engine==='starlight'||engine==='topaz')s.quality=engine==='flux'?'2K':'4K'
  if(engine==='byte')s.outputFps=30
  return {...s,engine}
}
export const isSeed=(e:Engine)=>e==='seedance'||e==='flash'
export const modelName=(s:Settings)=>engines[s.engine]+(s.tool==='edit'&&isSeed(s.engine)?' Edit':'')
export function describe(s:Settings){
  if(s.tool==='translate')return s.from+' → '+s.language+' · '+(s.speakers||'Auto')+' speakers'
  if(s.tool==='voice')return s.engine==='local'?s.pitch+' semitones':s.voice+' · Stability '+s.stability+'%'+(s.denoise?' · Denoise':'')
  if(isSeed(s.engine))return [s.tool==='extend'?s.direction+' · '+s.extra+'s':'',s.quality,s.bitrate,s.prompt.trim()].filter(Boolean).join(' · ')
  if(s.engine==='sam'||s.engine==='birefnet')return (s.engine==='sam'?s.prompt:s.subject)+(s.mask?' · Alpha mask':' · Cutout video')
  if(s.engine==='h3')return [s.ratio,s.quality,s.prompt].join(' · ')
  if(s.tool==='upscale'&&s.engine!=='local')return [s.quality,s.engine==='flux'?s.creativity:s.engine==='byte'?s.tier+' · '+s.scene:s.preset,s.outputFps?s.outputFps+' FPS':'',s.prompt].filter(Boolean).join(' · ')
  if(s.engine==='depth')return s.size+' · '+s.palette+' · '+s.resolution+' · '+s.frames+' frames'+(s.side?' · Side by side':'')
  switch(s.tool){
    case 'extend':return s.extension+' · +'+s.extra+'s'
    case 'reframe':return s.ratio+' · Position '+s.x+'%, '+s.y+'%'
    case 'upscale':return s.quality+' · Lanczos'
    case 'background':return 'Color key '+s.color+' · '+s.tolerance+'% tolerance'
    case 'hdr':return s.format==='EXR 16-bit'?'Linear EXR sequence':s.format+' · PQ · BT.2020 · '+s.nits+' nits'
    case 'fps':return s.fps+' fps · '+s.interpolation
    default:return [s.look,s.brightness?'Brightness '+s.brightness:'',s.contrast!==100?'Contrast '+s.contrast+'%':'',
      s.saturation!==100?'Saturation '+s.saturation+'%':'',s.end?s.start+'–'+s.end+'s':'',!s.sound?'Muted':''].filter(Boolean).join(' · ')
  }
}
