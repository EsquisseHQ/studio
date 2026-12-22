// Match the preview's coupled change in speed and pitch without recording playback.
export async function renderVoice(file:Blob,rate:number){
  const hz=44100
  const decoder=new OfflineAudioContext(1,1,hz)
  const input=await decoder.decodeAudioData(await file.arrayBuffer())
  const channels=Math.min(input.numberOfChannels,2)
  const frames=Math.ceil(input.length/rate)
  const context=new OfflineAudioContext(channels,frames,hz)
  const source=context.createBufferSource()
  source.buffer=input
  source.playbackRate.value=rate
  source.connect(context.destination)
  source.start()
  const rendered=await context.startRendering()
  const samples=Array.from({length:channels},(_,i)=>rendered.getChannelData(i))
  const bytes=frames*channels*2
  const pcm=new DataView(new ArrayBuffer(44+bytes))
  const label=(offset:number,value:string)=>{
    for(let i=0;i<value.length;i++)pcm.setUint8(offset+i,value.charCodeAt(i))
  }
  label(0,'RIFF')
  pcm.setUint32(4,36+bytes,true)
  label(8,'WAVEfmt ')
  pcm.setUint32(16,16,true)
  pcm.setUint16(20,1,true)
  pcm.setUint16(22,channels,true)
  pcm.setUint32(24,hz,true)
  pcm.setUint32(28,hz*channels*2,true)
  pcm.setUint16(32,channels*2,true)
  pcm.setUint16(34,16,true)
  label(36,'data')
  pcm.setUint32(40,bytes,true)
  let offset=44
  for(let i=0;i<frames;i++)for(let c=0;c<channels;c++){
    const value=Math.min(1,Math.max(-1,samples[c][i]))
    pcm.setInt16(offset,Math.round(value*(value<0?32768:32767)),true)
    offset+=2
  }
  return new Blob([pcm],{type:'audio/wav'})
}
