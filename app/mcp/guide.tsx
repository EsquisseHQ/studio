'use client'
import { useCopy } from '../i18n'

import { useEffect, useState, type ReactNode } from 'react'
import type { McpClient } from '../../lib/mcp-directory'
import { draftLink } from '../../lib/studio-drafts'
import { VideoIcon } from '../video/video-media'
import { ClientIcon } from './client-icon'

const sample = 'Glass perfume bottle on warm sandstone, amber reflections and long shadows at golden hour.'
const brief = 'Write a concise image prompt for a luxury perfume campaign on warm sandstone at golden hour. Describe the composition, light and materials. Return just the prompt.'

const cloud = {
  chatgpt:{
    launch:'https://chatgpt.com/plugins',
    action:'Open ChatGPT Plugins',
    chat:'https://chatgpt.com/',
    start:'Open Plugins in ChatGPT',
    path:'In an eligible workspace, select + and choose “Add custom MCP server”.',
    connect:'Create the Esquisse plugin',
    finish:'Review the tools, then select Esquisse in a chat and ask for an image draft.',
    request:'Use Esquisse to draft a perfume ad in golden light.'
  },
  claude:{
    launch:'https://claude.ai/customize/connectors',
    action:'Open Claude Connectors',
    chat:'https://claude.ai/duet',
    start:'Open Connectors in Claude',
    path:'Choose + Add, then “Add custom connector”.',
    connect:'Add Esquisse as a connector',
    finish:'Enable Esquisse in a new conversation and ask Claude for a draft link.',
    request:'Create a warm editorial perfume shot with Esquisse.'
  },
  'grok-bot':{
    launch:'grokbot://app/v1/prompt?text=',
    chat:'grokbot://app/v1/prompt?text='+encodeURIComponent(brief),
    action:'Open Grok Bot',
    start:'Open Connect apps in Grok Bot',
    path:'In the desktop app, choose “Add a custom connector” at the bottom of the list.',
    connect:'Choose Remote HTTPS',
    finish:'Save the connector, then ask your Bot to prepare an Esquisse draft in the next message.',
    request:'Prepare an Esquisse image draft for a perfume campaign.'
  }
}

const agents = {
  'claude-code':{
    command:'claude mcp add --transport http esquisse',
    start:'Connect from your project folder',
    check:'Open Claude Code in that folder and run /mcp to check the Esquisse connection.',
    session:'claude', request:'Draft a golden-hour fragrance shot using Esquisse.'
  },
  codex:{
    command:'codex mcp add esquisse --url',
    start:'Connect from your terminal',
    check:'Run codex mcp list to check for esquisse, then start a new Codex session.',
    session:'codex', request:'Use Esquisse to draft a perfume image for the product page.'
  },
  hermes:{
    command:'hermes mcp add esquisse --url',
    start:'Register Esquisse in your terminal',
    check:'Choose no authentication, enable create_draft and run /reload mcp in Hermes.',
    session:'hermes', request:'Prepare a perfume campaign draft and return the Studio link.'
  }
}

function Copy({text,label,secondary=false,compact=false}:{text:string;label:string;secondary?:boolean;compact?:boolean}) {
  const ui=useCopy()
  const [state,setState] = useState<'idle'|'copied'|'manual'>('idle')
  useEffect(()=>{
    if (state!=='copied') return
    const id = setTimeout(()=>setState('idle'),1800)
    return ()=>clearTimeout(id)
  },[state])
  return <>
    <button className={compact?'mcp-inline-copy':secondary?'mcp-switch':'mcp-copy'} title={compact?label:undefined} type="button" disabled={!text} onClick={async()=>{
      try { await navigator.clipboard.writeText(text); setState('copied') }
      catch { setState('manual') }
    }}><VideoIcon name={state==='copied'?'check':'copy'}/><span className={compact?'sr-only':undefined} aria-live="polite">{state==='copied'?ui("Copied"):label}</span></button>
    {state==='manual' && <textarea readOnly aria-label={label} value={text} autoFocus onFocus={e=>e.currentTarget.select()}/>}
  </>
}

function Launch({client,href,label}:{client:McpClient;href:string;label:string}) {
  return <a className="mcp-launch" href={href} target={href.startsWith('https://')?'_blank':undefined} rel="noopener noreferrer">
    <ClientIcon id={client.id}/>{label}
  </a>
}

function Snippet({text,label}:{text:string;label:string}) {
  return <div className="mcp-snippet"><code>{text}</code><Copy text={text} label={label} compact/></div>
}

function Step({title,children}:{title:string;children:ReactNode}) {
  return <li><div><h3>{title}</h3>{children}</div></li>
}

function Alternative({children}:{children:ReactNode}) {
  const ui=useCopy()
  return <span className="mcp-alternative"><span>{ui("or")}</span>{children}</span>
}

function Instructions({client,origin,hosted,manual,onSwitch}:{
  client:McpClient;origin:string;hosted:boolean;manual:boolean;onSwitch:()=>void
}) {
  const ui=useCopy()
  const {id,name} = client
  const endpoint = origin && origin+'/api/mcp'
  if (id==='chatgpt'||id==='claude'||id==='grok-bot') {
    const guide=cloud[id]
    const launch=id==='grok-bot' ? guide.launch+encodeURIComponent(hosted ?
      'Add Esquisse as a remote MCP connector at '+endpoint+' without authentication.' :
      'Show me where to add a custom Remote HTTPS connector in Grok Bot.') : guide.launch
    if (manual) return <>
      <ol>
        <Step title={'Send a brief to '+name}>
          {id==='grok-bot'?ui("Review the example in your primary Bot’s message box before sending."):ui("Copy the example brief and paste it into a new chat.")}
          <Snippet text={brief} label="Copy example brief"/>
        </Step>
        <Step title={ui("Paste the reply into the preview")}>{ui("Replace the sample image prompt with the text from")} {name}.</Step>
        <Step title={ui("Open the draft in Studio")}>{ui("Choose a model and adjust the framing before generating.")}</Step>
      </ol>
      <div className="mcp-actions">
        <Launch client={client} href={guide.chat} label={id==='claude'?'Open Claude Duet':'Open '+name}/>
        <Alternative><button className="mcp-switch" onClick={onSwitch}>{ui("View MCP setup")}</button></Alternative>
      </div>
    </>
    return <>
      <ol>
        <Step title={guide.start}>{guide.path}</Step>
        <Step title={guide.connect}>{hosted ?
          <>{ui("Enter the server URL and choose no authentication.")}<Snippet text={endpoint} label="Copy MCP URL"/></> :
          <>{ui("Use a public Studio URL ending in")} <b>/api/mcp</b>. For this local Studio, choose “Try with a prompt”.</>}</Step>
        <Step title={'Start a draft in '+name}>{guide.finish}</Step>
      </ol>
      <div className="mcp-actions">
        <Launch client={client} href={launch} label={guide.action}/>
        <Alternative><button className="mcp-switch" onClick={onSwitch}>{ui("Try with a prompt")}</button></Alternative>
      </div>
    </>
  }
  if (id==='cli') {
    const setup=endpoint && 'Use built-in MCP to connect to Esquisse at '+endpoint+
      ' via Streamable HTTP (no auth). Call create_draft with type "image" and prompt "Perfume bottle at golden hour". Return the link without generating.'
    return <>
      <ol>
        <Step title={ui("Send the setup prompt")}>
          {ui("Paste this into an MCP-enabled coding agent in your terminal.")}{!hosted && ' Run it on the same computer as Studio.'}
          <code className="mcp-agent-prompt">{setup}</code>
        </Step>
        <Step title={ui("Open your first draft")}>{ui("Follow the link your agent returns. You can also ask for a video, voiceover or music draft.")}</Step>
      </ol>
      <div className="mcp-actions"><Copy label="Copy prompt for your agent" text={setup}/></div>
    </>
  }
  if (id==='other') return <>
    <ol>
      <Step title={ui("Add an MCP server")}>{ui("Name the server Esquisse in your client’s MCP settings.")}{!hosted && ' Use a client on this computer.'}</Step>
      <Step title={ui("Choose Streamable HTTP")}>{ui("Paste this URL and select no authentication.")}<code>{endpoint}</code></Step>
      <Step title={ui("Enable create_draft")}>{ui("Ask your client for a draft and follow the link to Studio.")}</Step>
    </ol>
    <div className="mcp-actions"><Copy label="Copy MCP URL" text={endpoint}/></div>
  </>
  const agent=agents[id]
  const command=endpoint && agent.command+' '+endpoint
  const setup=command && 'Set up Esquisse for '+name+' on this computer. If this server is already connected, reuse it. Otherwise run this command:\n'+command+
    '\n'+agent.check+' Tell me if I need to complete a step. Once connected, use create_draft to prepare an image draft of a perfume bottle in golden light. Return the link without generating.'
  const launch=id==='hermes'?'hermes://launch':
    (id==='claude-code'?'claude://code/new?q=':'codex://threads/new?prompt=')+encodeURIComponent(setup)
  return <>
    <ol>
      <Step title={agent.start}>
        {id==='hermes'?ui("Run the command below, or copy the setup prompt and paste it into Hermes."):
          'Review the setup prompt in '+name+', or run this command in your terminal.'}
        <Snippet text={command} label="Copy command"/>
      </Step>
      <Step title={ui("Check the connection")}>{agent.check}</Step>
      <Step title={ui("Ask for your first draft")}>{agent.request}</Step>
    </ol>
    <div className="mcp-actions">
      <Launch client={client} href={launch} label={'Open '+name}/>
      {id==='hermes' ? <Copy label="Copy setup prompt for Hermes" text={setup} secondary/> :
        <Alternative><Copy label={'Copy setup prompt for '+name} text={setup} secondary/></Alternative>}
    </div>
  </>
}

function Example({id,manual}:{id:McpClient['id'];manual:boolean}) {
  const ui=useCopy()
  if (id==='chatgpt'||id==='claude'||id==='grok-bot') return <>
    <p className="mcp-question">{manual?ui("Write an image prompt for a luxury perfume campaign."):cloud[id].request}</p>
    <div className="mcp-response"><ClientIcon id={id}/>{manual?ui("Here’s a prompt to try in Esquisse."):ui("Here’s your editable Esquisse draft.")}</div>
  </>
  if (id==='other') return <dl className="mcp-settings">
    <div><dt>{ui("Server")}</dt><dd>Esquisse</dd></div>
    <div><dt>{ui("Transport")}</dt><dd>{ui("Streamable HTTP")}</dd></div>
    <div><dt>{ui("Tool")}</dt><dd>{ui("create_draft")}</dd></div>
  </dl>
  const cli=id==='cli'
  return <div className="mcp-console">
    {!cli && <p><b>$</b> {agents[id].session}</p>}
    <p><b>›</b> {cli?ui("Connect to Esquisse and draft a perfume shot at golden hour."):agents[id].request}</p>
    <p><VideoIcon name="check"/> Esquisse · create_draft</p>
  </div>
}

export function Guide({client,publicOrigin}:{client:McpClient;publicOrigin?:string}) {
  const ui=useCopy()
  const [origin,setOrigin]=useState('')
  const [prompt,setPrompt]=useState(sample)
  const [manualFor,setManualFor]=useState<string>()
  const {id,name}=client
  const manual=manualFor===id
  const hosted=origin.startsWith('https://') && origin===publicOrigin &&
    !['localhost','127.0.0.1','[::1]'].includes(new URL(origin).hostname)
  useEffect(()=>setOrigin(window.location.origin),[])
  return <div className="mcp-guide" data-platform={id}>
    <section className="mcp-instructions">
      <h2 className="mcp-name" aria-label={name}>
        {ui("Draft")} <em>images, video &amp; audio</em>
        <span>{id==='cli'?<>{ui("with your")} <ClientIcon id="cli"/>{ui("CLI agent")}</>:id==='other'?'with an MCP client':<>{ui("with")} <ClientIcon id={id}/>{name}</>}</span>
      </h2>
      <Instructions key={id+origin} client={client} origin={origin} hosted={hosted} manual={manual}
        onSwitch={()=>setManualFor(manual?undefined:id)}/>
    </section>
    <section className="mcp-preview" aria-label={ui("Studio draft preview")}>
      <div className="mcp-window">
        <header><span className="mcp-lights" aria-hidden="true"/><ClientIcon id={id}/>{id==='other'?ui("MCP settings"):id==='cli'?ui("CLI agent"):name}<small>{ui("Example")}</small></header>
        <Example id={id} manual={manual}/>
        <div className="mcp-draft">
          <img src="/atelier.webp" alt={ui("Sample perfume bottle on sunlit sandstone")}/>
          <div>
            <label htmlFor="mcp-prompt"><img src="/esquisse-logo.png" alt=""/>{ui("Image draft prompt")} <VideoIcon name="prompt"/></label>
            <textarea id="mcp-prompt" readOnly={!origin} value={prompt} maxLength={2000} onChange={e=>setPrompt(e.target.value)}
              placeholder={ui("Paste or write an image prompt…")} rows={4}/>
          </div>
        </div>
        <footer><span>{ui("Editable draft")}</span>
          <a href={prompt.trim()?draftLink('image',prompt):undefined} aria-disabled={!prompt.trim()}>{ui("Open in Studio")}</a>
        </footer>
      </div>
    </section>
  </div>
}
