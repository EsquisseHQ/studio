import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {mkdtemp,readFile,writeFile,unlink,rmdir,stat} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {z} from 'zod'
import {zipSync} from 'fflate'
import {readdir} from 'node:fs/promises'
import {hdrFormats,looks,rates,ratios} from '../../../../lib/video-edit'

const run=promisify(execFile)
const percent=z.number().min(0).max(100)
const edit=z.object({
  tool:z.enum(['edit','effects','voice','palette','relight','extend','reframe','upscale','background','hdr','fps']),
  pitch:z.number().int().min(-12).max(12),engine:z.literal('local'),start:z.number().min(0).max(600),end:z.number().min(0).max(600),sound:z.boolean(),
  brightness:z.number().min(-100).max(100),contrast:z.number().min(0).max(200),saturation:z.number().min(0).max(200),
  resolution:z.enum(['Auto','480p','720p','1080p']),look:z.enum(looks),ratio:z.enum(ratios),x:percent,y:percent,extra:z.number().int().min(1).max(30),
  extension:z.enum(['Hold last frame','Loop clip']),fps:z.literal(rates),format:z.enum(hdrFormats),mask:z.boolean(),
  interpolation:z.enum(['Blend','Motion estimation']),color:z.string().regex(/^#[0-9a-f]{6}$/i),
  tolerance:z.number().min(1).max(100),softness:percent,nits:z.number().int().min(100).max(1000),
  quality:z.enum(['720p','1080p','1440p','2160p'])
})
const filters={
  Original:'null',Cinema:'eq=contrast=1.13:saturation=0.85,colorbalance=bs=0.08:rh=0.07',
  Noir:'hue=s=0,eq=contrast=1.18',Amber:'colorbalance=rs=0.09:bh=-0.14:rm=0.08',
  Cool:'colorbalance=bm=0.14:rs=-0.08',Vivid:'eq=saturation=1.45:contrast=1.09',
  'Soft focus':'gblur=sigma=2',Mirror:'hflip'
}
function transform(s:z.infer<typeof edit>,w:number,h:number){
  switch(s.tool){
    case 'voice':return 'null'
    case 'edit':case 'effects':case 'relight':case 'palette':
      return filters[s.look]+',eq=brightness='+s.brightness/100+':contrast='+s.contrast/100+':saturation='+s.saturation/100
    case 'extend':return s.extension==='Loop clip'?'null':'tpad=stop_mode=clone:stop_duration='+s.extra
    case 'reframe':{
      const [a,b]=s.ratio.split(':').map(Number)
      const unit=2*Math.floor(Math.min(w/a,h/b)/2)
      if(!unit)throw Error('Clip too small')
      return 'crop='+a*unit+':'+b*unit+':(iw-ow)*'+s.x/100+':(ih-oh)*'+s.y/100+(s.resolution==='Auto'?'':',scale='+(a>=b?'-2:'+parseInt(s.resolution):parseInt(s.resolution)+':-2')+':flags=lanczos')
    }
    case 'upscale':{
      const size=parseInt(s.quality)
      if(size*Math.max(w,h)/Math.min(w,h)>8192)throw Error('Output too wide or tall')
      return 'scale='+(w>=h?'-2:'+size:size+':-2')+':flags=lanczos'
    }
    case 'background':return 'format=rgba,colorkey=0x'+s.color.slice(1)+':'+s.tolerance/100+':'+s.softness/100+(s.mask?',alphaextract,format=yuv420p':',format=yuva420p')
    case 'fps':return 'tpad=stop_mode=clone:stop_duration=0.2,minterpolate=fps='+s.fps+':mi_mode='+(s.interpolation==='Blend'?'blend':'mci')
    case 'hdr':return s.format==='EXR 16-bit'?'setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709:range=limited,zscale=t=linear:npl=100,format=gbrpf32le':'setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709:range=limited,zscale=t=linear:npl=100,format=gbrpf32le,'+
      'zscale=p=2020:t=smpte2084:m=2020_ncl:r=limited:npl='+s.nits+',format=yuv420p10le'
  }
}

const inputArgs=['-protocol_whitelist','file','-format_whitelist','mov,matroska,webm']
export async function renderLocal(file:File,options:unknown,signal:AbortSignal){
  const s=edit.parse(options)
  const alpha=s.tool==='background'&&!s.mask,hdr=s.tool==='hdr'
  const pro=hdr&&s.format==='ProRes 10-bit',exr=hdr&&s.format==='EXR 16-bit'
  const dir=await mkdtemp(join(tmpdir(),'esquisse-edit-'))
  const source=join(dir,'input'),target=join(dir,exr?'frame-%06d.exr':pro?'out.mov':alpha?'out.webm':'out.mp4')
  const config={signal,windowsHide:true,timeout:300000,maxBuffer:1024*1024}
  try{
    await writeFile(source,new Uint8Array(await file.arrayBuffer()))
    const info=await run('ffprobe',['-v','error',...inputArgs,'-show_entries','format=duration:stream=codec_type,width,height,avg_frame_rate:stream_side_data=rotation','-of','json',source],config)
    const probe=JSON.parse(info.stdout)
    const video=probe.streams.find((v:{codec_type:string})=>v.codec_type==='video')
    if(s.tool==='voice'&&!probe.streams.some((v:{codec_type:string})=>v.codec_type==='audio'))
      return Response.json({error:'This clip has no audio track. Choose a clip with speech.'},{status:422})
    const duration=Number(probe.format.duration)
    if(!video||!(duration>0&&duration<=600)||!video.width||!video.height||
      Math.max(video.width,video.height)>8192||video.width*video.height>9000000)throw Error('Unsupported media')
    const rotated=Math.abs(video.side_data_list?.[0]?.rotation)===90
    const width=rotated?video.height:video.width,height=rotated?video.width:video.height
    const trim=s.tool==='edit'
    const start=trim?s.start:0,end=trim&&s.end?Math.min(duration,s.end):duration
    if(end-start<.08)throw Error('Invalid trim')
    const length=end-start+(s.tool==='extend'?s.extra:0)
    const repeat=s.tool==='extend'&&s.extension==='Loop clip'
    if(exr){
      const [n,d]=video.avg_frame_rate.split('/').map(Number)
      if(!(duration*n/d*width*height*7<=160000000))return Response.json({error:'Trim the clip first. EXR sequences are limited to 160 MB.'},{status:413})
    }
    const codec=exr?['-c:v','exr','-format','half','-compression','none']:
      pro?['-c:v','prores_ks','-profile:v','3','-pix_fmt','yuv422p10le','-color_primaries','bt2020','-color_trc','smpte2084','-colorspace','bt2020nc']:
      alpha?['-c:v','libvpx-vp9','-pix_fmt','yuva420p','-b:v','0','-crf','25','-auto-alt-ref','0','-cpu-used','4']:
      hdr?['-c:v','libx265','-pix_fmt','yuv420p10le','-tag:v','hvc1','-preset','veryfast','-crf','18','-color_primaries','bt2020',
        '-color_trc','smpte2084','-colorspace','bt2020nc','-x265-params','pools=3:log-level=error']:
      ['-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p']
    const vf='pad=ceil(iw/2)*2:ceil(ih/2)*2,'+transform(s,width,height)+',setsar=1'
    await run('ffmpeg',['-hide_banner','-nostdin','-loglevel','error','-filter_threads','3',
      ...repeat?['-stream_loop','-1']:[],...inputArgs,'-ss',String(start),'-i',source,
      '-map','0:v:0',...s.sound&&!exr?['-map','0:a:0?','-c:a',alpha?'libopus':'aac']:['-an'],
      ...s.tool==='voice'?['-af','rubberband=pitch='+Math.pow(2,s.pitch/12)]:[],
      '-t',String(length),'-vf',vf,...codec,'-threads','4','-map_metadata','-1',
      ...exr?['-frames:v',String(Math.floor(160000000/(width*height*7)))]:alpha?[]:['-movflags','+faststart'],target],config)
    if(exr){
      const frames:Record<string,Uint8Array>={}
      for(const name of await readdir(dir))if(name.endsWith('.exr'))frames[name]=await readFile(join(dir,name))
      if(!Object.keys(frames).length)throw Error('No frames')
      return new Response(new Uint8Array(zipSync(frames,{level:0})),{headers:{'Content-Type':'application/zip','Cache-Control':'no-store'}})
    }
    if((await stat(target)).size>512*1024*1024)throw Error('Output too large')
    return new Response(new Uint8Array(await readFile(target)),{headers:{
      'Content-Type':pro?'video/quicktime':alpha?'video/webm':'video/mp4','Cache-Control':'private, no-store'}})
  }finally{
    if(exr)for(const name of await readdir(dir))if(name.endsWith('.exr'))await unlink(join(dir,name)).catch(()=>{})
    await Promise.all([source,target].map(path=>unlink(path).catch(()=>{})))
    await rmdir(dir).catch(()=>{})
  }
}

// The voice model receives only the audio. The video stays on this computer.
export async function voiceTrack(file:File,replacement?:ArrayBuffer){
  const dir=await mkdtemp(join(tmpdir(),'esquisse-voice-'))
  const video=join(dir,'input'),audio=join(dir,'speech.mp3'),output=join(dir,'result.mp4')
  try{
    await writeFile(video,new Uint8Array(await file.arrayBuffer()))
    if(replacement)await writeFile(audio,new Uint8Array(replacement))
    await run('ffmpeg',['-hide_banner','-nostdin','-v','error',...inputArgs,'-i',video,
        ...replacement?['-protocol_whitelist','file','-format_whitelist','mp3,wav','-i',audio,'-map','0:v:0','-map','1:a:0','-c:v','libx264','-preset','veryfast','-threads','3',
        '-pix_fmt','yuv420p','-af','apad','-shortest','-c:a','aac','-t','600','-movflags','+faststart',output]:
        ['-map','0:a:0','-vn','-t','601','-ac','1','-ar','44100','-b:a','128k',audio]],
      {timeout:300000,windowsHide:true})
    if(replacement)return new File([new Uint8Array(await readFile(output))],'result.mp4',{type:'video/mp4'})
    const duration=await run('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',audio],{windowsHide:true})
    if(!(Number(duration.stdout)>0&&Number(duration.stdout)<=600))throw Error('Unsupported duration')
    return new File([new Uint8Array(await readFile(audio))],'speech.mp3',{type:'audio/mpeg'})
  }finally{
    await Promise.all([video,audio,output].map(path=>unlink(path).catch(()=>{})))
    await rmdir(dir).catch(()=>{})
  }
}
