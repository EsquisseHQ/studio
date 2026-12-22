import {useEffect,useState} from 'react'

export function Picture({data}:{data:Blob}) {
  const [url,setUrl]=useState('')
  useEffect(()=>{
    const next=URL.createObjectURL(data)
    setUrl(next)
    return ()=>URL.revokeObjectURL(next)
  },[data])
  return url?<img src={url} alt="" onLoad={({currentTarget:img})=>img.style.setProperty('--ratio',String(img.naturalWidth/img.naturalHeight))}/>:null
}
