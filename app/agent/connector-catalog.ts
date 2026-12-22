import { mcpPlugins } from '../../lib/mcp-directory'

export type Connector = {name:string; detail:string; icon?:string; endpoint?:string}
type Group = {title:string; icon:'grid'|'chatBubble'|'workflow'|'calendar'|'book'|'list'|'code'|'videoPlay'|'prompt'; apps:Connector[]}
const app = (name:string,detail:string,icon?:string):Connector => ({name,detail,icon})
const pluginIcons:Record<string,string> = {photoshop:'adobe-photoshop','after-effects':'adobe-after-effects',premiere:'adobe-premiere',figma:'figma',blender:'blender'}

export const connectorGroups:Group[] = [
  {title:'Ads',icon:'grid',apps:[
    app('Meta Ads','Plan campaigns and organize creative for Meta ad accounts.','meta-icon'),
    app('TikTok Ads','Prepare video assets and campaign briefs for TikTok Ads Manager.','tiktok-icon')
  ]},
  {title:'Communication',icon:'chatBubble',apps:[
    app('WhatsApp Business','Manage customer conversations on WhatsApp with business messaging, reusable templates, and media sharing.','whatsapp-icon'),
    app('Slack','Share creative work and collect feedback in team channels.','slack-icon'),
    app('Twilio','Prepare SMS notifications for a production workflow.','twilio-icon'),
    app('Telegram','Collect reference images and creative briefs from a Telegram chat.','telegram'),
    app('Discord Bot','Bring project updates into community channels.','discord-icon')
  ]},
  {title:'Social media & publishing',icon:'workflow',apps:[
    app('LinkedIn','Prepare posts, images and video for your professional audience.','linkedin-icon'),
    app('TikTok','Organize short videos and prepare creator posts.','tiktok-icon'),
    app('X','Draft updates and organize media for a publishing schedule.')
  ]},
  {title:'Email & calendar',icon:'calendar',apps:[
    app('Gmail','Bring email briefs and replies into a project.','google-gmail'),
    app('Google Calendar','Coordinate shoot dates, reviews and delivery deadlines.','google-calendar'),
    app('SendGrid','Prepare email campaigns and delivery updates.','sendgrid-icon'),
    app('Microsoft Outlook','Organize production email and calendar events.')
  ]},
  {title:'Documents',icon:'book',apps:[
    app('Google Drive','Organize source files and shared project folders.','google-drive'),
    app('Google Docs','Work from shared briefs, scripts and treatments.'),
    app('Microsoft OneDrive','Find creative assets in your shared files.','microsoft-onedrive'),
    app('Google Sheets','Track schedules, shot lists and campaign deliverables.'),
    app('Dropbox','Organize files for review and delivery.','dropbox'),
    app('Notion','Collect project notes and production references.','notion-icon')
  ]},
  {title:'Management',icon:'list',apps:[
    app('HubSpot','Coordinate campaigns with contacts and deals.','hubspot'),
    app('Salesforce','Work from CRM accounts, leads and opportunities.','salesforce'),
    app('Linear','Track creative requests and production issues.','linear-icon'),
    app('Jira','Organize tasks and production milestones.','jira'),
    app('Todoist','Turn project checklists into tasks.','todoist-icon')
  ]},
  {title:'Development',icon:'code',apps:[
    app('GitHub','Coordinate changes, issues and reviews across repositories.','github-icon'),
    app('Supabase','Work with project databases and asset storage.','supabase-icon')
  ]},
  {title:'Video & media',icon:'videoPlay',apps:[
    app('OpenAI Whisper','Transcribe spoken audio for captions and edits.','openai-icon'),
    app('YouTube Analytics','Review audience and video performance reports.','youtube-icon'),
    app('Vimeo','Organize videos and share review cuts.','vimeo-icon'),
    app('YouTube Data','Work with channel videos and playlists.','youtube-icon'),
    app('Frame.io','Collect timecoded review notes on your cuts.')
  ]},
  {title:'Other',icon:'grid',apps:[
    app('WebScraping.AI','Gather text from public reference pages for a brief.'),
    app('ElevenLabs','Prepare voiceovers and sound effects for your edit.')
  ]},
  {title:'Creative tools',icon:'prompt',apps:mcpPlugins.map(p=>app(p.name,p.detail,pluginIcons[p.id]))}
]

export const workflows = [
  {name:'Turn product shots into a Meta ad campaign',app:'Meta Ads',tool:'Google Drive',detail:'Collect the approved product shots in Drive, then group the square and vertical crops for a Meta campaign.'},
  {name:'Share a creative brief with Régie on Telegram',app:'Telegram',tool:'Google Docs',detail:'Gather a client’s notes and reference frames from Telegram into a shared production brief in Google Docs.'},
  {name:'Prepare a TikTok post from your latest cut',app:'TikTok',tool:'Google Sheets',detail:'Pair each vertical cut with its caption, cover frame and release date in a publishing sheet.'},
  {name:'Review a rough cut with your team in Slack',app:'Slack',tool:'Frame.io',detail:'Bring a review cut into the production channel, then collect timestamped feedback for the next edit.'}
]

const storageKey='esquisse.regie.connector-library.v1'
export const allApps=connectorGroups.flatMap(group=>group.apps)
export function readLibrary():Connector[] {
  const rows:unknown=JSON.parse(localStorage.getItem(storageKey) || '[]')
  if(!Array.isArray(rows)) return []
  return rows.flatMap(row=>{
    if(!row || typeof row.name!=='string') return []
    if(typeof row.endpoint==='string') return [appEndpoint(row.name,row.endpoint)]
    return allApps.filter(item=>item.name===row.name)
  })
}
export function appEndpoint(name:string,endpoint:string):Connector {
  return {name,endpoint,detail:'Custom MCP server configuration'}
}
export function writeLibrary(items:Connector[]) {
  localStorage.setItem(storageKey,JSON.stringify(items.map(({name,endpoint})=>({name,endpoint}))))
}
