import {asBlob,layer,openImage,surface,type Layer} from './projects'

export type Line={original:string;text:string;x:number;y:number;w:number;h:number}
export async function detectText(canvas:HTMLCanvasElement):Promise<Line[]>{
  const {createWorker,PSM}=await import('tesseract.js')
  const root=location.origin+'/api/ocr'
  const worker=await createWorker(['eng','fra'],1,{workerPath:root+'/worker.min.js',corePath:root,langPath:root,workerBlobURL:false})
  try{
    await worker.setParameters({tessedit_pageseg_mode:PSM.SPARSE_TEXT})
    const {data}=await worker.recognize(canvas,{}, {blocks:true})
    return (data.blocks??[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines)).filter(l=>l.text.trim()&&l.confidence>25).map(l=>{
      const {x0,y0,x1,y1}=l.bbox
      return {text:l.text.trim(),original:l.text.trim(),x:x0,y:y0,w:x1-x0,h:y1-y0}
    })
  }finally{await worker.terminate()}
}

// Sample paper and ink in the bounding box. Keep the unmodified source below the new layer.
export function replaceLines(base:HTMLCanvasElement,lines:Line[]){
  const c=surface(base.width,base.height),ctx=c.getContext('2d')!,src=base.getContext('2d')!
  ctx.drawImage(base,0,0)
  for(const l of lines){
    if(l.text===l.original)continue
    const {x,y,w,h}=l
    const data=src.getImageData(x,y,w,h).data
    const bg=src.getImageData(x,Math.max(0,y-2),w,1).data
    const color=[0,0,0]
    for(let i=0;i<bg.length;i+=4)for(let k=0;k<3;k++)color[k]+=bg[i+k]/w
    let best=-1,ink='black'
    for(let i=0;i<data.length;i+=4){
      const diff=(data[i]-color[0])**2+(data[i+1]-color[1])**2+(data[i+2]-color[2])**2
      if(diff>best){best=diff;ink='rgb('+data.slice(i,i+3).join(',')+')'}
    }
    ctx.fillStyle='rgb('+color.join(',')+')'
    ctx.fillRect(x-1,y-1,w+2,h+2)
    ctx.fillStyle=ink
    ctx.font='600 '+Math.round(h*1.25)+'px Arial'
    ctx.textBaseline='middle'
    ctx.fillText(l.text,x,y+h/2,w)
  }
  return c
}

// Split the color distribution into disjoint masks so recomposing retains the pixels.
export async function separate(base:HTMLCanvasElement,count:number,size:number,fast:boolean){
  const k=size/Math.max(base.width,base.height)
  const c=surface(base.width*k,base.height*k),{width:w,height:h}=c
  const ctx=c.getContext('2d')!
  ctx.drawImage(base,0,0,w,h)
  const rgba=ctx.getImageData(0,0,w,h).data
  const labels=new Uint8Array(w*h)
  const samples:number[]=[]
  for(let i=0;i<labels.length;i+=Math.max(1,Math.floor(labels.length/10000)))if(rgba[i*4+3])samples.push(i*4)
  if(!samples.length)throw Error('Select a visible layer first.')
  const lum=(i:number)=>rgba[i]*.3+rgba[i+1]*.6+rgba[i+2]*.1
  samples.sort((a,b)=>lum(a)-lum(b))
  const centers=Array.from({length:count},(_,n)=>{
    const i=samples[Math.floor((n+.5)*samples.length/count)]
    return [rgba[i],rgba[i+1],rgba[i+2]]
  })
  function nearest(i:number){
    let min=Infinity,at=0
    for(let j=0;j<count;j++){
      const rgb=centers[j]
      const dist=(rgba[i]-rgb[0])**2+(rgba[i+1]-rgb[1])**2+(rgba[i+2]-rgb[2])**2
      if(dist<min){min=dist;at=j}
    }
    return at
  }
  if(!fast)for(let run=0;run<6;run++){
    const sums=centers.map(()=>[0,0,0,0])
    for(const i of samples){
      const sum=sums[nearest(i)]
      for(let j=0;j<3;j++)sum[j]+=rgba[i+j]
      sum[3]++
    }
    sums.forEach((s,j)=>{if(s[3])centers[j]=s.slice(0,3).map(v=>v/s[3])})
  }
  const limits=centers.map(([r,g,b])=>.3*r+.6*g+.1*b)
  for(let i=0;i<labels.length;i++){
    if(fast){
      const v=lum(i*4)
      let n=0
      while(n<count-1&&v>(limits[n]+limits[n+1])/2)n++
      labels[i]=n
    }else labels[i]=nearest(i*4)
  }
  const layers:Layer[]=[]
  for(let n=0;n<count;n++){
    const slice=ctx.createImageData(w,h)
    const pixels=new Uint32Array(slice.data.buffer),input=new Uint32Array(rgba.buffer)
    for(let i=0;i<labels.length;i++)if(labels[i]===n)pixels[i]=input[i]
    ctx.putImageData(slice,0,0)
    layers.push(layer(await asBlob(c),n===0?'Background':'Layer '+(n+1),n===0))
  }
  return layers
}

export function download(blob:Blob,name:string){
  const url=URL.createObjectURL(blob),link=document.createElement('a')
  link.href=url;link.download=name;link.click()
  setTimeout(()=>URL.revokeObjectURL(url),60000)
}

export async function exportLayers(layers:Layer[],width:number,height:number,crop:boolean){
  const {zipSync}=await import('fflate')
  const files:Record<string,Uint8Array>={}
  for(const [index,l] of layers.entries()){
    const img=await openImage(l.data)
    let c=surface(width,height)
    const ctx=c.getContext('2d')!
    ctx.globalAlpha=l.opacity
    ctx.drawImage(img,l.x*width,l.y*height,width,height)
    if(crop){
      const pixels=ctx.getImageData(0,0,width,height).data
      let x0=width,y0=height,x1=-1,y1=-1
      for(let i=0;i<width*height;i++)if(pixels[i*4+3]){
        const x=i%width,y=Math.floor(i/width)
        x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1)
      }
      const small=surface(x1-x0+1,y1-y0+1)
      small.getContext('2d')!.drawImage(c,-x0,-y0)
      c=small
    }
    const filename=String(index+1).padStart(2,'0')+'-'+l.name.replace(/[^\p{L}\p{N}_ -]/gu,'_').slice(0,65)+'.png'
    files[filename]=new Uint8Array(await (await asBlob(c)).arrayBuffer())
  }
  download(new Blob([new Uint8Array(zipSync(files,{level:0}))],{type:'application/zip'}),crop?'cropped-layers.zip':'positioned-layers.zip')
}
