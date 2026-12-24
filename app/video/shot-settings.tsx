import { Label, useCopy } from '../i18n'
import { useId, useRef, type CSSProperties, type ReactNode } from 'react'
import { VideoIcon } from './video-media'

type Props = {
  seconds: readonly [number, number]
  duration: number
  ratios: readonly string[]
  ratio: string
  onDuration: (value: number) => void
  onRatio: (value: string) => void
}

function SettingButton({label,value,target}: {label:string;value:string;target:string}) {
  const ui=useCopy()
  return <button type="button" className="vc-setting vc-shot-trigger" popoverTarget={target} aria-label={ui(label)+': '+ui(value)}>
    <small><Label text={label}/></small><strong><Label text={value}/></strong><VideoIcon name="arrow"/>
  </button>
}

export function ShotChoice({label,value,options,onChange,icon}: {
  label:string;value:string;options:readonly string[];onChange:(value:string)=>void;icon?:(option:string)=>ReactNode
}) {
  const id = useId()
  const panel = useRef<HTMLDivElement>(null)
  return <>
    <SettingButton label={label} value={value} target={id}/>
    <div ref={panel} popover="auto" id={id} role="group" aria-label={'Choose '+label.toLowerCase()} className="vc-shot-pop vc-choice-pop">
      <small><Label text={label}/></small>
      {options.map(option => <button type="button" key={option} aria-pressed={value === option} onClick={() => {
        onChange(option)
        panel.current?.hidePopover()
        document.querySelector<HTMLButtonElement>(`[popovertarget="${id}"]`)?.focus()
      }}>
        {icon?.(option)}<Label text={option}/>{value === option && <span className="vc-choice-check" aria-hidden="true">✓</span>}
      </button>)}
    </div>
  </>
}

function ratioShape(option:string) {
  if(option==='Auto')return <VideoIcon name="auto"/>
  const [width,height] = option.split(':').map(Number)
  return <span className="vc-ratio-shape" aria-hidden="true"><i style={{width:16*width/Math.max(width,height),height:16*height/Math.max(width,height)}}/></span>
}

export function ShotSettings({seconds,duration,ratios,ratio,onDuration,onRatio}: Props) {
  const durationId = useId()
  const [min,max] = seconds
  const marks = [min,...[10,15,20,30].filter(value => value > min && value < max),max]
  // Each pair of marked durations occupies the same width, including 20–30s.
  const segment = marks.findIndex((_,index) => duration <= marks[index+1])
  const position = segment + (duration-marks[segment])/(marks[segment+1]-marks[segment])
  const last = marks.length-1

  return <div className="vc-pair">
    <SettingButton label="Duration" value={duration+'s'} target={durationId}/>
    <div popover="auto" id={durationId} role="group" aria-label="Total duration" className="vc-shot-pop vc-duration-pop">
      <label htmlFor={durationId+'-range'}><Label text="Total duration"/></label>
      <strong>{duration}<small>s</small></strong>
      <input id={durationId+'-range'} type="range" min={0} max={last} step="any" value={position}
        aria-valuemin={min} aria-valuemax={max} aria-valuenow={duration} aria-valuetext={duration+' seconds'}
        style={{'--fill':position/last*100+'%'} as CSSProperties}
        onChange={event => {
          const point = event.currentTarget.valueAsNumber
          const index = Math.min(Math.floor(point),last-1)
          onDuration(Math.round(marks[index]+(point-index)*(marks[index+1]-marks[index])))
        }} onKeyDown={event => {
          const steps: Record<string,number> = {ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1,PageUp:5,PageDown:-5,Home:min-duration,End:max-duration}
          if (Object.hasOwn(steps,event.key)) {
            event.preventDefault()
            onDuration(Math.min(max,Math.max(min,duration+steps[event.key])))
          }
        }}/>
      <div className="vc-scale" aria-hidden="true">{marks.map((mark,index) =>
        <span key={mark} style={{left:index/last*100+'%'}}>{mark}</span>)}</div>
    </div>
    {ratios.length?<ShotChoice label="Aspect ratio" value={ratio} options={ratios} onChange={onRatio} icon={ratioShape}/>:<span className="vc-setting"><small><Label text="Aspect ratio"/></small><strong><Label text="Source ratio"/></strong></span>}
  </div>
}
