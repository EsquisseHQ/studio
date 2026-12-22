import type { ImageTool } from '../../../lib/image-tools'
import {surface} from './projects'
import {applyGrade,type Grades} from './grading'
import {replaceLines,type Line} from './layer-operations'

export const tools={
  layers:'Layer Decomposition',text:'Edit text',crop:'Expand & Crop',upscale:'Upscale',cut:'Remove background',
  grade:'Color Grading',enhance:'Enhancer',relight:'Relight',angles:'Angles',
} as const
export type Effect=ImageTool|keyof typeof tools|'edit'
export type Point={x:number,y:number}
export type Adjustment={
  tool:Effect,level:number,scale:number,position:Point,color:string,text:string,extra:HTMLImageElement[]
  size:number;count:number;fast:boolean;target?:string;lines?:Line[]
  frame:[number,number,number,number];turn:number;tilt:number;zoom:number
  sharp:number;denoise:number;face:boolean;strength:number;creativity:number
  preset:string;engine:string;hard:boolean;back:boolean;grade:Grades;grain:number;blend:string
}

export function preview(base:HTMLCanvasElement,a:Adjustment) {
  const {tool,level,scale,position,color,text,extra}=a
  if(tool==='layers')return base
  if(tool==='grade')return applyGrade(base,a.grade,a.blend,a.grain,extra[0])
  if(tool==='text'&&a.lines?.length)return replaceLines(base,a.lines)
  if(tool==='crop'){
    const [x,y,right,bottom]=a.frame
    const width=base.width*(right-x),height=base.height*(bottom-y)
    const factor=Math.min(1,4096/Math.max(width,height))
    const c=surface(width*factor,height*factor)
    c.getContext('2d')!.drawImage(base,-x*base.width*factor,-y*base.height*factor,base.width*factor,base.height*factor)
    return c
  }
  const ratio=tool==='upscale'?scale:1
  const factor=Math.min(ratio,4096/Math.max(base.width,base.height))
  const el=surface(base.width*factor,base.height*factor)
  const w=el.width,h=el.height
  const ctx=el.getContext('2d')!
  ctx.imageSmoothingQuality='high'
  if(tool==='angles'){
    ctx.translate(w/2,h/2)
    const yaw=a.turn*Math.PI/180,pitch=a.tilt*Math.PI/180,z=1+a.zoom/20
    ctx.scale(z,z)
    ctx.transform(.65+.35*Math.cos(yaw),.18*Math.sin(yaw),.18*Math.sin(pitch),Math.cos(pitch),0,0)
    ctx.drawImage(base,-w/2,-h/2,w,h)
    return el
  }
  if(tool==='edit')ctx.filter='brightness('+level+'%)'
  if(tool==='text'){
    ctx.font='bold '+Math.max(8,level*w/1000)+'px sans-serif'
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.fillStyle=color
    ctx.fillText(text,w*position.x,h*position.y,w*.96)
    return el
  }
  ctx.drawImage(base,0,0,w,h)
  ctx.filter='none'
  if(tool==='upscale'||tool==='enhance'){
    const soft=surface(w,h).getContext('2d')!
    soft.filter='blur('+Math.max(1,w/850)+'px)'
    soft.drawImage(el,0,0)
    const img=ctx.getImageData(0,0,w,h),d=img.data,b=soft.getImageData(0,0,w,h).data
    const boost=({'Topaz':1,'ByteDance Upscale':.75,'Topaz Generative':1.45} as Record<string,number>)[a.engine]??1
    for(let i=0;i<d.length;i+=4){
      const skin=d[i]>d[i+1]&&d[i+1]>d[i+2]&&d[i]-d[i+2]>15
      const amount=tool==='enhance'?level/100*(a.preset==='Soft skin'?-.86:a.preset==='Realistic skin'?.6:1.15):
        (a.sharp*boost-a.denoise)/100+(a.face&&skin?a.strength/130:0)
      const noise=tool==='enhance'&&a.preset==='Imperfect skin'?level/9:a.face&&skin?a.creativity/5:0
      for(let j=i;j<i+3;j++)d[j]+=(d[j]-b[j])*amount+noise*((Math.imul(i,1234567)>>>0)/4294967296-.5)
    }
    ctx.putImageData(img,0,0)
  }
  if(tool==='cut'){
    const pixels=ctx.getImageData(0,0,w,h),d=pixels.data
    const source=(Math.min(h-1,Math.floor(position.y*h))*w+Math.min(w-1,Math.floor(position.x*w)))*4
    const r=d[source],g=d[source+1],b=d[source+2]
    for(let i=0;i<d.length;i+=4){
      if((d[i]-r)**2+(d[i+1]-g)**2+(d[i+2]-b)**2<=level**2)d[i+3]=0
    }
    ctx.putImageData(pixels,0,0)
  }
  if (tool === 'relight') {
    const x = position.x * w, y = position.y * h
    const light = ctx.createRadialGradient(x,y,0,x,y,Math.max(w,h)*(a.hard?.48:.93))
    ctx.globalCompositeOperation='source-atop'
    ctx.globalAlpha=level/200
    light.addColorStop(0,a.back?'#000000':color)
    if(a.hard)light.addColorStop(.7,a.back?'#000000':color)
    light.addColorStop(1,a.back?color:color+'00')
    ctx.fillStyle = light; ctx.fillRect(0, 0, w, h)
  }
  if (tool === 'mangaka') {
    const original = ctx.getImageData(0, 0, w, h).data
    const pitch = Math.max(3, Math.round(level / 10))
    ctx.fillStyle = 'white'; ctx.fillRect(0,0,w,h)
    ctx.fillStyle = '#141218'
    for (let y = 0; y < h; y += pitch) {
      for (let x = 0; x < w; x += pitch) {
        const i = (y*w+x)*4
        const ink = 1 - (.299*original[i]+.587*original[i+1]+.114*original[i+2])/255
        ctx.beginPath(); ctx.arc(x,y,Math.sqrt(ink)*pitch*.69,0,2*Math.PI); ctx.fill()
      }
    }
  }
  if (tool === 'moodboard' && extra.length) {
    const images = [base, ...extra]
    const cols = Math.ceil(Math.sqrt(images.length)), rows = Math.ceil(images.length / cols)
    const cw = w/cols, ch = h/rows
    ctx.fillStyle = '#161418'; ctx.fillRect(0,0,w,h)
    images.forEach((img, i) => {
      const fit = Math.min(cw/img.width,ch/img.height)*.95
      const iw = img.width*fit, ih = img.height*fit
      ctx.drawImage(img,(i%cols)*cw+(cw-iw)/2,Math.floor(i/cols)*ch+(ch-ih)/2,iw,ih)
    })
  }
  if (tool === 'face-swap' && extra[0]) {
    const img = extra[0], fw = w * level / 300, fh = fw * img.height / img.width
    const x = position.x*w, y = position.y*h
    ctx.save(); ctx.beginPath(); ctx.ellipse(x,y,fw/2,fh/2,0,0,2*Math.PI); ctx.clip()
    ctx.drawImage(img,x-fw/2,y-fh/2,fw,fh); ctx.restore()
  }

  return el
}
