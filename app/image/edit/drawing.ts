import type {Point} from './effects'
import {asBlob,openImage,surface,type Selection} from './projects'

export const shapes=['line','arrow','rectangle','circle'] as const
export type Shape=typeof shapes[number]
export const modes={move:'Select',pan:'Hand',select:'Regional edit',lasso:'Lasso edit',canvas:'Brush',eraser:'Eraser',shapes:'Shapes',ellipse:'Ellipse selection',inpaint:'Inpaint'}
export type Mode=keyof typeof modes

export function drawShape(ctx:CanvasRenderingContext2D,shape:Shape,a:Point,b:Point){
  const dx=b.x-a.x,dy=b.y-a.y
  ctx.beginPath()
  if(shape==='rectangle')ctx.rect(a.x,a.y,dx,dy)
  else if(shape==='circle')ctx.ellipse(a.x+dx/2,a.y+dy/2,Math.abs(dx/2),Math.abs(dy/2),0,0,2*Math.PI)
  else{
    ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y)
    if(shape==='arrow'){
      const angle=Math.atan2(dy,dx),len=Math.min(Math.hypot(dx,dy)*.48,Math.max(14,ctx.lineWidth*3.5))
      for(const sign of [-1,1]){
        ctx.moveTo(b.x,b.y)
        ctx.lineTo(b.x-len*Math.cos(angle+sign*.55),b.y-len*Math.sin(angle+sign*.55))
      }
    }
  }
  ctx.stroke()
}
export function regionPath(region:Selection,w:number,h:number){
  const p=new Path2D()
  region.points.forEach(({x,y},i)=>i?p.lineTo(x*w,y*h):p.moveTo(x*w,y*h))
  p.closePath()
  return p
}
export function bounds({points}:Selection,w:number,h:number){
  let x=w,y=h,r=0,b=0
  for(const pt of points){
    x=Math.min(x,Math.floor(w*pt.x));y=Math.min(y,Math.floor(h*pt.y))
    r=Math.max(r,Math.ceil(w*pt.x));b=Math.max(b,Math.ceil(h*pt.y))
  }
  return {x,y,width:r-x,height:b-y}
}
export function regionImage(image:HTMLCanvasElement,region:Selection){
  const {x,y,width,height}=bounds(region,image.width,image.height)
  const c=surface(width,height)
  c.getContext('2d')!.drawImage(image,-x,-y)
  return c
}
export async function clippedResult(blob:Blob,region:Selection,base:HTMLCanvasElement){
  const {x,y,width,height}=bounds(region,base.width,base.height)
  const c=surface(base.width,base.height),ctx=c.getContext('2d')!
  ctx.clip(regionPath(region,c.width,c.height))
  ctx.drawImage(await openImage(blob),x,y,width,height)
  return asBlob(c)
}
export function selection(kind:Selection['kind'],a:Point,b:Point,trail:Point[],w:number,h:number):Selection{
  const points=kind==='lasso'?trail:kind==='select'?[a,{x:b.x,y:a.y},b,{x:a.x,y:b.y}]:
    Array.from({length:96},(_,i)=>({x:(a.x+b.x+(b.x-a.x)*Math.cos(i*Math.PI/48))/2,y:(a.y+b.y+(b.y-a.y)*Math.sin(i*Math.PI/48))/2}))
  const clamp=(n:number)=>Math.max(0,Math.min(1,n))
  return {kind,points:points.map(p=>({x:clamp(p.x/w),y:clamp(p.y/h)}))}
}
export function outline(canvas:HTMLCanvasElement,region:Selection){
  const ctx=canvas.getContext('2d')!,k=canvas.width/(canvas.getBoundingClientRect().width||canvas.width)
  const path=regionPath(region,canvas.width,canvas.height)
  ctx.save()
  ctx.fillStyle='#be87ff32';ctx.fill(path)
  ctx.strokeStyle='#15141b';ctx.lineWidth=k*2;ctx.stroke(path)
  ctx.setLineDash([5*k,4*k]);ctx.strokeStyle='white';ctx.lineWidth=k*1.5;ctx.stroke(path)
  ctx.restore()
}
