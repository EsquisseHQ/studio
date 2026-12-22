import {formats,formatSize,type ImageModelId} from '../../../lib/image-formats'

export async function post<T>(action:string,data:unknown):Promise<T>{
  const url=action==='generate'?'/v1/images/generations':'/api/studio/'+action
  const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json','X-Esquisse-Client':'studio'},body:JSON.stringify(data)})
  const body=await response.json()
  if(!response.ok)throw new Error(body.error||'Could not reach Image Studio.')
  return body
}

export function closest(model:ImageModelId,ratio:number) {
  if(formatSize(model,'Auto'))return 'Auto'
  const supported=formats.filter(f=>f!=='Auto'&&formatSize(model,f))
  function distance(f:string){
    const [w,h]=f.split(':').map(Number)
    return Math.abs(Math.log((w/h)/ratio))
  }
  return supported.sort((a,b)=>distance(a)-distance(b))[0]
}
