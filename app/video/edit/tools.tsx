import { Label } from '../../i18n'
import type {ReactNode} from 'react'
import {toolNames,type Tool} from '../../../lib/video-edit'
import {VideoIcon} from '../video-media'

export const tools=[
  ['edit','Make targeted changes','M5 15 15 5l4 4L9 19H5z M13 7l4 4M5 3v6M2 6h6M19 14v6m-3-3h6'],
  ['extend','Generate a continuation','M3 5v14l9-7zM12 5v14l9-7z'],
  ['reframe','Resize and reposition for any format','M6 3v14q0 1 1 1h14M3 6h14q1 0 1 1v14M11 3h10v10'],
  ['upscale','Increase video resolution','M10 4H4v6M4 4l7 7M14 4h6v6M14 20h6v-6m0 6-7-7M4 14v6h6'],
  ['background','Cut out the subject','M4 3h16v18H4zM12 3v18M4 9h8M4 15h8M8 3v18M4 3h4v6H4zM8 9h4v6H8zM4 15h4v6H4z'],
  ['hdr','Convert SDR footage to HDR','M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 3v18M15 7v10M18 10v4'],
  ['fps','Increase frame rate','M4 18a10 10 0 1 1 16 0M12 14l5-6M6 12h1m1-4 1 1m3-4v1M12 12a2 2 0 1 0 .1 0'],
  ['depth','Depth maps from media','M3 8l9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5']
] as const

export function ToolList({open}:{open:(id:Tool)=>void}){
  return <>
    <div className="ve-banner"><strong><Label text="EDITING TOOLS"/></strong><span><Label text="Modify, restyle, change angles, transform"/></span></div>
    <div className="ve-tools">{tools.map(([id,hint,path],i)=>
      <button key={id} aria-label={toolNames[id]} onClick={()=>open(id)} title={hint}>
        <span><svg width="20" height="20" viewBox="0 0 24 24" fill={i===1?'currentColor':'none'} stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round"><path d={path}/></svg>
          {i>=4&&<b>NEW</b>}</span>
        <span><strong>{toolNames[id]}</strong><small>{hint}</small></span><VideoIcon name="arrow"/>
      </button>)}</div>
  </>
}

export function Field({label,children}:{label:string,children:ReactNode}){
  return <label className="ve-field"><span>{label}</span>{children}</label>
}
export function Slider({label,value,min=0,max=100,step=1,unit='%',change}:{
  label:string,value:number,min?:number,max?:number,step?:number,unit?:string,change:(v:number)=>void
}){
  return <label className="ve-range"><span>{label}<output>{value}{unit}</output></span>
    <input aria-label={label} style={{'--progress':100*(value-min)/(max-min||1)+'%'} as React.CSSProperties} type="range" min={min} max={max} step={step} value={value} onChange={e=>change(e.target.valueAsNumber)}/></label>
}
