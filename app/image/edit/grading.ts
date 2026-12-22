import {surface} from './projects'

export const groups={
  'Color Correct':['Temp','Hue','Saturation','Contrast','Split Tone'],
  'Soften Details':['Radius','Detail'],
  Bloom:['Radius','Bright','Fade'],
  Halation:['Radius','Strength','Threshold'],
  'Lens Instructions':['Strength','Radius','Vignette','Distortion'],
  Exposure:['Stops'],
  'Film Grain':['Strength','Bias']
}
export type Group=keyof typeof groups
export type Grades=Partial<Record<Group,number[]>>
export const looks:Record<string,Grades>={
  None:{},Natural:{'Color Correct':[3,0,9,6,0]},
  'B&W Film':{'Color Correct':[0,0,-100,22,0],'Film Grain':[.22,0]},
  'Split Tone':{'Color Correct':[-5,0,5,12,.65]},
  'Soft Skin':{'Color Correct':[7,0,-4,0,0],'Soften Details':[3,.7]},
  'Soft Nature Relight':{'Color Correct':[2,-4,20,0,.1],Bloom:[10,2,.28]},
  Cinematic:{'Color Correct':[-15,-4,-10,28,.32],'Lens Instructions':[0,0,.48,0]},
  '16mm Film':{'Color Correct':[12,0,-8,16,.22],'Film Grain':[.32,.1],Halation:[8,.4,.5]},
  'Old Lens':{'Color Correct':[24,0,-20,-10,.18],'Lens Instructions':[.4,6,.45,.2]}
}
export function defaultValues(g:Group){
  return g==='Bloom'?[0,4,0]:g==='Halation'?[6,.3,.5]:groups[g].map(()=>0)
}
export function limits(group:Group,label:string){
  if(group==='Color Correct')return label==='Split Tone'?[-1,1,.1]:[-100,100,label==='Hue'?.1:1]
  if(label==='Radius')return [0,50,1]
  if(label==='Bright')return [0,8,.1]
  if(label==='Stops')return [-4,4,.01]
  return [['Bias','Distortion'].includes(label)?-1:0,1,.01]
}
export function applyGrade(base:HTMLCanvasElement,g:Grades,blend:string,grain:number,ref?:HTMLImageElement){
  const w=base.width,h=base.height,c=surface(w,h)
  const ctx=c.getContext('2d')!
  const [temp,hue,sat,contrast,split]=g['Color Correct']??[0,0,0,0,0]
  ctx.filter='brightness('+2**(g.Exposure?.[0]??0)+') hue-rotate('+hue+'deg) saturate('+(100+sat)+'%) contrast('+(100+contrast)+'%)'
  ctx.drawImage(base,0,0);ctx.filter='none'
  const [soft,detail]=g['Soften Details']??[0,0]
  const [strength,radius,vignette,warp]=g['Lens Instructions']??[0,0,0,0]
  function overlay(filter:string,alpha:number,mode:GlobalCompositeOperation){
    if(alpha<=0)return
    ctx.save();ctx.globalAlpha=alpha;ctx.filter=filter;ctx.globalCompositeOperation=mode
    ctx.drawImage(c,0,0);ctx.restore()
  }
  if(soft)overlay('blur('+soft+'px)',1-detail,'source-atop')
  if(g.Bloom){
    const [r,b,f]=g.Bloom
    overlay('brightness('+b+') blur('+r+'px)',f,blend==='Screen'?'screen':'soft-light')
  }
  if(g.Halation){
    const [r,s,t]=g.Halation
    overlay('contrast(2) brightness('+(1.35-t)+') sepia(1) saturate(5) hue-rotate(-35deg) blur('+r+'px)',s,'screen')
  }
  if(strength)overlay('blur('+radius+'px)',strength,'source-atop')
  const [noise,bias]=g['Film Grain']??[0,0]
  const shift=[0,0,0]
  if(ref){
    const sm=surface(1,1).getContext('2d')!
    sm.drawImage(ref,0,0,1,1)
    const target=sm.getImageData(0,0,1,1).data
    sm.clearRect(0,0,1,1);sm.drawImage(base,0,0,1,1)
    const input=sm.getImageData(0,0,1,1).data
    for(let i=0;i<3;i++)shift[i]=(target[i]-input[i])*.7
  }
  if(temp||split||noise||ref||vignette||warp){
    const img=ctx.getImageData(0,0,w,h),d=img.data,src=warp?d.slice():d
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=(y*w+x)*4,dx=x/w-.5,dy=y/h-.5,r=(dx*dx+dy*dy)*2
      if(warp){
        const xx=Math.round(x-dx*w*warp*r*.3),yy=Math.round(y-dy*h*warp*r*.3)
        const j=4*(Math.max(0,Math.min(h-1,yy))*w+Math.max(0,Math.min(w-1,xx)))
        for(let k=0;k<4;k++)d[i+k]=src[j+k]
      }
      const tint=temp*.6+split*(d[i+1]-128)
      const seed=Math.imul(Math.floor(x/grain)+Math.floor(y/grain)*w,1597334677)
      const value=noise*100*((Math.imul(seed^(seed>>>16),2246822519)>>>0)/4294967296-.5+bias*.5)
      for(let j=0;j<3;j++)d[i+j]=(d[i+j]+shift[j]+value+tint*(1-j))*(1-vignette*r)
    }
    ctx.putImageData(img,0,0)
  }
  return c
}
