export const mcpClients = [
  {id:'chatgpt', name:'ChatGPT', mark:'◎', tone:'mint', detail:'Explore a model in chat and ask for a generation quote.'},
  {id:'claude', name:'Claude', mark:'✳', tone:'amber', detail:'Turn a creative brief into a studio request from a conversation.'},
  {id:'claude-code', name:'Claude Code', mark:'❯_', tone:'coral', detail:'Request studio assets while working on a project in the terminal.'},
  {id:'codex', name:'Codex', mark:'{ }', tone:'iris', detail:'Prepare a generation request alongside the code that uses the asset.'},
  {id:'telegram', name:'Telegram', mark:'➤', tone:'blue', detail:'A proposed bot bridge for requesting a quote from a Telegram conversation.'},
  {id:'cli', name:'CLI', mark:'>_', tone:'slate', detail:'A proposed command-line interface for inspecting models, quotes and receipts.'}
] as const

export const mcpGuides = [
  {id:'overview', name:'Overview', detail:'Esquisse is exploring the Model Context Protocol as a way for creative tools and assistants to work with the studio. Client and plugin entries describe proposed integrations.'},
  {id:'quick-start', name:'Quick start', detail:'Try the image simulator to see the intended workflow: choose a format, review the quote, generate a sample and download its receipt.'},
  {id:'tools', name:'Tools', detail:'The proposed agent workflow starts with model discovery and a price quote. An accepted quote would identify the generation request and its receipt.'},
  {id:'connection', name:'Connection & API keys', detail:'Connection instructions and authentication details will appear here when the Esquisse MCP endpoint is available.'}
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
