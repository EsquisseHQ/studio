'use client'
import { useCopy } from '../i18n'

import { useId } from 'react'
import { VideoIcon } from '../video/video-media'

export type ClassicOptions = {web:boolean; extractUrls:boolean}

export function ClassicSettings({options, change}:{options:ClassicOptions; change:(options:ClassicOptions)=>void}) {
  const ui=useCopy()
  const id = useId()
  return <>
    <button className="pg-settings-trigger" type="button" aria-label={ui("Chat settings")} title={ui("Chat settings")} popoverTarget={id}>
      <VideoIcon name="sliders"/>
    </button>
    <div id={id} role="dialog" aria-label={ui("Chat settings")} popover="auto" className="pg-classic-settings">
      <header><strong>{ui("Settings")}</strong><button type="button" aria-label={ui("Close settings")} popoverTarget={id} popoverTargetAction="hide"><VideoIcon name="close"/></button></header>
      {([
        ['web','web','Web search','Search the web for current information.'],
        ['extractUrls','link','URL extraction','Read the contents of links in your message.']
      ] as const).map(([key,icon,label,description])=>
        <button key={key} type="button" role="switch" aria-label={label} aria-checked={options[key]} aria-describedby={id+key} onClick={()=>change({...options,[key]:!options[key]})}>
          <span><strong><VideoIcon name={icon}/>{label}</strong><small id={id+key}>{description}</small></span><i aria-hidden="true"/>
        </button>
      )}
    </div>
  </>
}
