import { Label } from '../i18n'
import Link from 'next/link'
import { Navigation } from '../navigation'
import { clientLink, mcpClients, mcpGuides, mcpPlugins } from '../../lib/mcp-directory'
import { ClientIcon } from './client-icon'
import { Guide } from './guide'
import { draftLink } from '../../lib/studio-drafts'
import './mcp.css'

export const metadata = { title: 'MCP · Esquisse' }

const examples = [
  {type:'image', label:'Image', title:'Iris in bloom', art:'/studies/iris.webp',
    prompt:'Macro photograph of a pale lilac iris. Tiny drops of dew catch the morning sun along the folds of a translucent petal. Soft film grain and shallow depth of field.'},
  {type:'video', label:'Video', title:'Midnight drive', art:'/studies/coupe.webp',
    prompt:'Track a silver sports coupe from a low rear angle through a curved tunnel at night. Amber lights streak past as the camera eases closer. A low engine note builds.'},
  {type:'speech', label:'Voice', title:'Fashion voiceover', art:'/studies/portrait.webp',
    prompt:'The city wakes slowly. A glint of silver, a flash of skin, the last of the morning light. Wear what stays with you.'},
  {type:'music', label:'Music', title:'After hours', art:'/motion/solo.webp',
    prompt:'An intimate late-night acoustic guitar instrumental at 80 BPM. Fingerpicked nylon strings, faint tape hiss and a soft, warm bass line. No vocals.'}
] as const

const levels=[5,12,8,21,30,17,42,51,26,10,19,32,14,30,57,38,19,13,35,25,11,7]

function ExampleArt({example}:{example:typeof examples[number]}) {
  const photo=<img src={example.art} alt=""/>
  return <span className="mcp-art" aria-hidden="true">
    {example.type==='image' && <span className="mcp-prints">{photo}{photo}{photo}</span>}
    {example.type==='video' && <span className="mcp-film">{photo}{photo}{photo}</span>}
    {example.type==='speech' && <span className="mcp-voice">
      {levels.map((level,i)=><i key={i} style={{height:level+'%'}}/>)}
      {photo}
      {levels.map((level,i)=><i key={i} style={{height:levels[levels.length-1-i]+'%'}}/>)}
    </span>}
    {example.type==='music' && <span className="mcp-sleeve">{photo}</span>}
  </span>
}

export default async function McpPage({searchParams}: {searchParams: Promise<{client?:string; guide?:string; plugin?:string}>}) {
  const params = await searchParams
  const configured = process.env.ESQUISSE_PUBLIC_ORIGIN
  const publicOrigin = configured && URL.canParse(configured) ? new URL(configured).origin : undefined
  const client = mcpClients.find(item => item.id === params.client) ?? mcpClients[0]
  const plugin = mcpPlugins.find(item => item.id === params.plugin)
  const guide = mcpGuides.find(item => item.id === params.guide)
  const legacy = plugin ?? guide
  return <><Navigation/><main className="mcp-page">
    <h1 className="sr-only"><Label text="Connect to Esquisse"/></h1>
    <nav aria-label="Integration guides" className="mcp-tabs">
      {mcpClients.map(item => <Link key={item.id} href={clientLink(item)} prefetch={false} scroll={false}
        aria-current={!legacy && client.id===item.id ? 'page' : undefined}>
        <ClientIcon id={item.id}/>{item.name}
      </Link>)}
    </nav>
    {legacy ? <section className="mcp-legacy">
      <h2>{legacy.name}</h2><p>{plugin && 'Planned · '}{legacy.detail}</p>
      <Link href="/mcp"><Label text="View connection guides"/></Link>
    </section> : <Guide client={client} publicOrigin={publicOrigin}/>}
    <section className="mcp-examples" aria-labelledby="create-title">
      <h2 id="create-title"><Label text="Create content with"/> <span>Esquisse</span></h2>
      <div>{examples.map(example => <a key={example.type} data-medium={example.type} href={draftLink(example.type,example.prompt)}>
        <ExampleArt example={example}/>
        <span className="mcp-caption"><strong>{example.title}</strong><small>{example.label}</small></span>
      </a>)}</div>
    </section>
  </main></>
}
