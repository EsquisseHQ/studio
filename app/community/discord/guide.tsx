'use client'
import { useCopy } from '../../i18n'

import { useState } from 'react'
import { discordInvite } from '../../../lib/discord'
import { AccountIcon } from '../../account-icon'
import { CommunityIcon as Icon } from '../icons'

const channels = [
  {name:'creations', icon:'image', hint:'Share a shot and ask for feedback.',
    message:'First pass on Final Turn. Would you keep the camera moving all the way through the bend?',
    reply:'I’d hold on the car for one more beat before the cut.', shot:'coupe', title:'Final Turn'},
  {name:'ideas-and-feedback', icon:'sparkle', hint:'Suggest a change to the Studio.',
    message:'I keep switching between two crops. Could we compare them side by side before exporting?',
    reply:'A split view would help me check the framing on vertical shots too.', shot:'portrait', title:'Portrait study'},
  {name:'contribute', icon:'code', hint:'Find people to build with.',
    message:'I’m working on keyboard controls for the video player. Anyone up for testing on a laptop?',
    reply:'I can test the shortcuts on my Mac. Send me the branch.', shot:'wave', title:'At Water Level'}
] as const

export function DiscordGuide(){
  const ui=useCopy()
  const [selected,select]=useState(0)
  const [copied,setCopied]=useState(false)
  const [fallback,setFallback]=useState('')
  const channel=channels[selected]
  async function copy(){
    try {
      await navigator.clipboard.writeText(discordInvite)
      setFallback('')
      setCopied(true)
      setTimeout(()=>setCopied(false),2000)
    } catch {setFallback(discordInvite)}
  }
  return <main className="dc-page">
    <div className="dc-layout">
      <header className="dc-intro">
        <h1>Esquisse<br/><span>{ui("on Discord.")}</span></h1>
        <p>{ui("Show us what you’re making, swap workflows and talk to the people building Esquisse.")}</p>
        <div className="dc-actions">
          <a href="/join-community" target="_blank" rel="noopener noreferrer">
            <img src="/connector-icons/discord-icon.svg" width="21" height="17" alt=""/>{ui("Join Discord")}<Icon name="open"/>
          </a>
          <button onClick={copy} aria-live="polite"><Icon name={copied?'check':'copy'}/>{copied?ui("Copied"):ui("Copy invite")}</button>
        </div>
        {fallback&&<input autoFocus readOnly aria-label="Discord invite" onFocus={e=>e.target.select()} value={fallback}/>}
      </header>
      <section className="dc-channels" aria-labelledby="dc-heading">
        <h2 id="dc-heading">{ui("Explore the channels")}</h2>
        <div>{channels.map((item,i)=><button key={item.name} aria-pressed={selected===i}
          aria-controls="dc-example" onClick={()=>select(i)}>
          <AccountIcon name={item.icon}/>
          <span><strong>#{item.name}</strong>{item.hint}</span>
        </button>)}</div>
      </section>
      <section className="dc-stage" aria-label={ui("Channel preview")}>
        <div id="dc-example" aria-live="polite" aria-atomic="true">
          <div className="dc-top"><img src="/esquisse-logo.png" width="26" height="26" alt="Esquisse"/>
            <strong><span>#</span> {channel.name}</strong><small>{ui("Example")}</small>
          </div>
          <div className="dc-post">
            <img src="/studies/iris.webp" alt=""/>
            <div><strong>{ui("Mika")}</strong><p>{channel.message}</p>
              <a href={'/community#shot='+channel.shot} aria-label={'View '+channel.title+' in Shots'}>
                <img src={'/studies/'+channel.shot+'.webp'} alt=""/>
                <span>{channel.title}<Icon name="open"/></span>
              </a>
            </div>
          </div>
          <div className="dc-post">
            <img src="/studies/chrome.webp" alt=""/>
            <div><strong>{ui("Noa")}</strong><p>{channel.reply}</p></div>
          </div>
        </div>
      </section>
    </div>
  </main>
}
