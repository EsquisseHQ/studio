import {seedLanguages} from '../../../../lib/audio-studio'
import {z} from 'zod'
import {languages,voiceNames,palettes,presets,scenes} from '../../../../lib/video-edit'
import {cast} from '../../../../lib/speech-catalog'

const prompt=z.string().trim().max(2000)
const seed=z.object({
  motion:z.enum(['transfer','swap']).optional(),
  engine:z.enum(['seedance','flash']),tool:z.enum(['edit','extend','effects','palette','relight']),
  quality:z.enum(['480p','720p','1080p','4K']),prompt:prompt.min(1),extra:z.number().int().min(4).max(30),
  sound:z.boolean(),bitrate:z.enum(['High','Standard']),direction:z.enum(['Sequel','Prequel']),
  ratio:z.enum(['9:16','3:4','1:1','4:3','16:9','21:9'])
})
const language=z.enum(Object.keys(languages) as (keyof typeof languages)[])
const schema=z.union([seed,
  z.object({engine:z.literal('seed-translation'),tool:z.literal('translate'),language:z.enum(Object.keys(seedLanguages) as (keyof typeof seedLanguages)[])}),
  z.object({engine:z.literal('mmaudio'),tool:z.literal('sfx'),prompt:prompt.min(1).max(450),duration:z.number().min(1).max(30)}),
  z.object({engine:z.literal('dubbing'),tool:z.literal('translate'),language,from:z.union([language,z.literal('Auto')]),speakers:z.number().int().min(0).max(10)}),
  z.object({engine:z.literal('voice'),tool:z.literal('voice'),voice:z.literal('custom')}),
  z.object({engine:z.literal('voice'),tool:z.literal('voice'),voice:z.string().refine(name=>voiceNames.some(v=>v===name)||cast.some(v=>v.name===name)),stability:z.number().int().min(0).max(100),denoise:z.boolean()}),
  z.object({engine:z.literal('depth'),tool:z.literal('depth'),palette:z.enum(palettes),size:z.enum(['VDA-Small','VDA-Base','VDA-Large']),
    resolution:z.enum(['Auto','360p','480p','720p','1080p']),frames:z.number().int().min(1).max(1800),side:z.boolean()}),
  z.object({engine:z.literal('birefnet'),tool:z.literal('background'),subject:z.enum(['General Use (Light)','Portrait','Matting']),mask:z.boolean()}),
  z.object({engine:z.literal('sam'),tool:z.literal('background'),prompt:prompt.min(1),mask:z.boolean()}),
  z.object({engine:z.literal('h3'),tool:z.literal('reframe'),prompt,quality:z.enum(['480p','768p','1080p']),ratio:z.enum(['9:16','3:4','1:1','4:3','16:9','21:9'])}),
  z.object({engine:z.literal('byte'),tool:z.literal('upscale'),quality:z.enum(['1080p','2K','4K','6K','8K']),scene:z.enum(scenes),
    tier:z.enum(['Fast','Standard','Pro']),outputFps:z.number().int().min(24).max(60)}),
  z.object({engine:z.enum(['flux','topaz','starlight']),tool:z.literal('upscale'),quality:z.enum(['720p','1080p','2K','4K']),
    creativity:z.enum(['Precise','Creative']),prompt,preset:z.enum(presets),outputFps:z.number().int().min(0).max(120)})
])
export function providerJob(options:unknown,video:string,images:string[],audio:string[],shortEdge:number){
  const s=schema.parse(options)
  const base={video_url:video}
  switch(s.engine){
    case 'seed-translation':
      if(!/^data:video\/(mp4|quicktime);/.test(video))throw Error('Choose a MOV or MP4 video for Seed Audio 1.5.')
      return {path:'bytedance/seed-audio-1.5/video-translation',input:{video_url:video,target_language:seedLanguages[s.language]}}
    case 'mmaudio':
      if(!video.startsWith('data:video/'))throw Error('Choose a video to generate matching sounds.')
      return {path:'fal-ai/mmaudio-v2',input:{video_url:video,prompt:s.prompt,duration:s.duration}}
    case 'dubbing':return {path:'fal-ai/elevenlabs/dubbing',input:{...(video.startsWith('data:audio/')?{audio_url:video}:base),target_lang:languages[s.language],
      source_lang:s.from==='Auto'?undefined:languages[s.from],num_speakers:s.speakers||undefined}}
    case 'voice':
      if(!('stability' in s)){
        if(audio.length!==1||!video)throw Error('Choose a single reference voice and a source recording.')
        return {path:'fal-ai/chatterbox/speech-to-speech',input:{source_audio_url:video,target_voice_audio_url:audio[0]}}
      }
      if(audio.length)throw Error('Select either a preset or a reference voice.')
      return {path:'fal-ai/elevenlabs/voice-changer',input:{audio_url:video,voice:s.voice,model_id:'eleven_multilingual_sts_v2',
      stability:s.stability/100,remove_background_noise:s.denoise,output_format:'mp3_44100_128'}}
    case 'seedance':case 'flash':{
      const flash=s.engine==='flash',effect=s.tool==='effects'
      if(images.length>(flash?10:30)||audio.length>(flash?5:10)||effect&&!images.length||
        flash&&!['480p','720p'].includes(s.quality))throw new Error('Unsupported references or resolution.')
      const prequel=s.tool==='extend'&&s.direction==='Prequel'
      if(s.motion&&(!video||!images.length||audio.length||s.tool!=='edit'||s.quality==='4K'))throw Error('Choose a motion video and reference images.')
      const task=prequel||effect||s.motion==='transfer'?'reference':s.tool==='extend'?'extension':'editing'
      return {path:'bytedance/seedance-2.5/'+(flash?'flash/':'')+'reference-to-video',
        input:{task,prompt:prequel?'Generate the events immediately before @Video1. End at its opening frame. '+s.prompt:s.prompt,
          video_urls:effect?[]:[video],image_urls:images,audio_urls:audio,resolution:s.quality.toLowerCase(),
          duration:task==='editing'?'auto':String(s.extra),aspect_ratio:effect?s.ratio:'auto',generate_audio:s.sound,bitrate_mode:s.bitrate.toLowerCase()}}
    }
    case 'depth':return {path:'fal-ai/depth-anything-video',input:{...base,model:s.size,colormap:s.palette,
      resolution:s.resolution.toLowerCase(),max_frames:s.frames,side_by_side:s.side}}
    case 'sam':return {path:'fal-ai/sam-3/video',input:{...base,prompt:s.prompt,apply_mask:!s.mask,video_output_type:s.mask?'X264 (.mp4)':'VP9 (.webm)'}}
    case 'birefnet':return {path:'fal-ai/birefnet/v2/video',input:{...base,model:s.subject,output_mask:s.mask,video_output_type:'VP9 (.webm)'}}
    case 'h3':return {path:'minimax/h3-max/reframe-video',input:{...base,prompt:s.prompt,aspect_ratio:s.ratio,resolution:s.quality}}
    case 'byte':return {path:'fal-ai/bytedance-upscaler/upscale/video',input:{...base,target_resolution:s.quality.toLowerCase(),
      target_fps:s.outputFps,enhancement_tier:s.tier.toLowerCase(),enhancement_preset:s.scene==='Common'?'general':s.scene.toLowerCase().replace(' ','_')}}
    default:{
      const factor=({'720p':720,'1080p':1080,'2K':1440,'4K':2160}[s.quality])/shortEdge
      if(!Number.isFinite(factor)||factor<=1||factor>10)throw Error('Select a larger output size up to 10× the source.')
      if(s.engine==='flux')return {path:'blackforestlabs/flux-video-upscale',input:{...base,upscale_factor:factor,
        creativity:s.creativity==='Precise'?'0':'1',prompt:s.prompt}}
      return {path:'fal-ai/topaz/upscale/video',input:{...base,upscale_factor:factor,model:s.engine==='starlight'?'Starlight Precise 2.5':s.preset,
        target_fps:s.outputFps||undefined,H264_output:true}}
    }
  }
}
