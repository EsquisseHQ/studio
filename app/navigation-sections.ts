export const sections = [
  ['/image', 'Image'], ['/video', 'Video'], ['/audio', 'Audio'], ['/mcp', 'MCP'], ['/models', 'Models'],
  ['/agent', 'Agentic'], ['/pricing', 'Pricing'], ['/more/api', 'API'], ['/community', 'Community'],
  ['/more', 'More']
] as const

export const icons = {
  '/image':'image', '/video':'video', '/audio':'audio', '/models':'grid', '/mcp':'plug',
  '/agent':'sparkle', '/pricing':'tag', '/more/api':'code', '/community':'community', '/more':'info'
} as const

export const defaultOrder=sections.map(([href])=>href).join(',')

// Saved arrangements can outlive a route. Keep known links once and append new ones.
export function orderedSections(order:string) {
  const links=new Set([...order.split(','),...defaultOrder.split(',')])
  return [...links].flatMap(path=>sections.filter(([href])=>href===path))
}
