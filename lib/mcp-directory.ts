export const mcpClients = [
  {id:'chatgpt', name:'ChatGPT'},
  {id:'claude', name:'Claude'},
  {id:'claude-code', name:'Claude Code'},
  {id:'codex', name:'Codex'},
  {id:'hermes', name:'Hermes'},
  {id:'grok-bot', name:'Grok Bot'},
  {id:'cli', name:'CLI'},
  {id:'other', name:'Other'}
] as const

export type McpClient = typeof mcpClients[number]
export const clientLink = (client:McpClient) => '/mcp?client='+client.id

export const mcpGuides = [
  {id:'quick-start', name:'Quick start', detail:'Choose an example to preview a prompt and open it in the Studio.'},
  {id:'tools', name:'Tools', detail:'The create_draft tool prepares an editable image, video, speech or music prompt. Open the link to review your settings before generating.'},
  {id:'connection', name:'Connection', detail:'Select Other for the Streamable HTTP server address. The draft tool needs no account or API key.'}
] as const

export const mcpPlugins = [
  {id:'photoshop', name:'Adobe Photoshop', detail:'Bring a generated image into a document as a layer.'},
  {id:'after-effects', name:'Adobe After Effects', detail:'Bring studio footage into a composition.'},
  {id:'premiere', name:'Adobe Premiere Pro', detail:'Add a rendered clip to a project bin.'},
  {id:'resolve', name:'DaVinci Resolve', detail:'Bring a rendered clip into the Media Pool.'},
  {id:'figma', name:'Figma', detail:'Place a studio image into a design frame.'},
  {id:'blender', name:'Blender', detail:'Use a generated image as a material texture.'}
] as const

export function guideLink(id: string) {
  return id === 'overview' ? '/mcp' : '/mcp?guide=' + id
}
