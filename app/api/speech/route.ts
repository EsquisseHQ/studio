import { StudioError } from '../../../lib/server'
import { accountId } from '../../../lib/auth'
import { apiError, json, readJson } from '../../../lib/api-http'
import { falUnavailable } from '../../../lib/fal-provider'
import { speechRequest } from '../../../lib/speech'
import { musicInput } from '../../../lib/music'
import { speechModels, voiceById } from '../../../lib/speech-catalog'
import { z } from 'zod'

const soundEffect=z.object({
  mode:z.literal('sfx'),confirm:z.literal('fal'),text:z.string().trim().min(1).max(450),
  duration_seconds:z.number().min(.5).max(22).optional(),loop:z.boolean(),
  prompt_influence:z.number().min(0).max(1).default(.3)
})

export const runtime = 'nodejs'
type RequestSettings = z.infer<typeof speechRequest>

function providerInput(s:RequestSettings) {
  const {family} = speechModels[s.model]
  const voices = s.voiceIds.map(id => voiceById(id)!)
  const mood = ['angry','tense','neutral','upbeat','happy'][s.mood+2]
  const direction = [s.notes,s.mood || s.expression!==5 ? mood+' delivery, intensity '+s.expression+'/10' : ''].filter(Boolean).join('. ')
  if (family==='Seed') {
    const images = s.references.filter(ref => ref.startsWith('data:image/'))
    const audio = [...voices.map(v => v.preview),...s.references.filter(ref => ref.startsWith('data:audio/'))]
    if (images.length>1 || (images.length && audio.length) || images.length+audio.length>3)
      throw new Error('Choose one image or up to three voices and audio clips.')
    const guidance = audio.length ? audio.map((_,i) => '@Audio'+(i+1)).join(', ')+' as voice reference.' : ''
    return {prompt:[guidance,direction,(direction || guidance) ? 'Spoken script: '+s.script : s.script].filter(Boolean).join('\n'),
      audio_urls:audio.length ? audio : undefined,image_url:images[0],output_format:s.format,sample_rate:s.sampleRate,
      speed:s.speed,pitch:s.pitch,volume:s.volume/100,...(s.model==='seed-audio-1.0' && {multilingual:true})}
  }
  if (s.references.length) throw new Error('Choose Seed Audio to use media references.')
  if (family==='ElevenLabs') {
    if (voices.length>1) throw new Error('Choose one voice for ElevenLabs.')
    return {text:[s.notes && '['+s.notes+']',s.mood && '['+mood+']',s.script].filter(Boolean).join(' '),
      voice:voices[0]?.id,stability:1-s.expression/10,output_format:'mp3_44100_128'}
  }
  if (voices.length) throw new Error('Choose Seed Audio or ElevenLabs to use these voices.')
  if (family==='Qwen') return {text:s.script,prompt:direction || undefined}
  if (family==='MiniMax') return {prompt:s.script,voice_setting:{speed:s.speed,pitch:s.pitch,vol:s.volume/100,
    emotion:s.mood<0?'angry':s.mood>0?'happy':'neutral'},voice_modify:{intensity:(s.expression-5)*20},
    audio_setting:{sample_rate:s.sampleRate,format:'mp3'}}
  return {text:s.script,voice_instruction:direction || undefined,output_format:'mp3',sample_rate:s.sampleRate,
    speed:s.speed,pitch:s.pitch,volume:s.volume/100}
}

export async function POST(request:Request) {
  let music=false
  try {
    if (request.headers.get('x-esquisse-client')!=='studio') return json({error:'Open Audio in the studio.'},403)
    if (!process.env.FAL_KEY) return json({error:'Audio generation requires a connected fal account.'},503)
    const unavailable = falUnavailable(await accountId(request))
    if (unavailable) return json({error:unavailable},403)
    const body=await readJson(request,42*1024*1024)
    let input,endpoint,format='mp3'
    if(body&&typeof body==='object'&&'mode' in body&&body.mode==='music'){
      music=true
      const job=musicInput(body)
      input=job.input
      endpoint=job.endpoint
    }else if(body&&typeof body==='object'&&'mode' in body&&body.mode==='sfx'){
      const {text,duration_seconds,loop,prompt_influence}=soundEffect.parse(body)
      input={text,duration_seconds,loop,prompt_influence}
      endpoint='fal-ai/elevenlabs/sound-effects/v2'
    }else{
      const settings=speechRequest.parse(body)
      try { input=providerInput(settings) } catch (error) {return json({error:(error as Error).message},400)}
      endpoint=speechModels[settings.model].endpoint
      format=settings.format
    }
    const signal=AbortSignal.any([request.signal,AbortSignal.timeout(music?600000:120000)])
    const response=await fetch('https://fal.run/'+endpoint,{
      method:'POST',headers:{Authorization:'Key '+process.env.FAL_KEY,'Content-Type':'application/json'},
      body:JSON.stringify(input),redirect:'error',signal})
    if (!response.ok) return json({error:'The audio provider declined the request (HTTP '+response.status+').'},502)
    const data=await response.json()
    const audio=new URL(data.audio.url)
    const trusted=audio.hostname.endsWith('.fal.media') || audio.hostname==='fal.media' ||
      (audio.hostname==='storage.googleapis.com' && audio.pathname.startsWith('/falserverless/'))
    if (audio.protocol!=='https:' || !trusted || audio.username || audio.password || audio.port) throw Error()
    const recording=await fetch(audio,{signal,redirect:'error'})
    if (!recording.ok || !recording.body) throw Error()
    return new Response(recording.body,{headers:{'Content-Type':format==='wav'?'audio/wav':'audio/mpeg','Cache-Control':'private, no-store'}})
  } catch (error) {
    if (error instanceof StudioError || error instanceof SyntaxError || (error instanceof Error && error.name==='ZodError')) return apiError(error)
    return json({error:music?'Could not retrieve the track. Check fal history before retrying.':'The speech provider could not deliver this take.'},502)
  }
}
