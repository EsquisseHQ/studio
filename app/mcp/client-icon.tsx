import type { McpClient } from '../../lib/mcp-directory'

const strokes = {
  cli:'m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
  other:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z'
}

export function ClientIcon({id}:{id:McpClient['id']}) {
  return <span aria-hidden="true" className="mcp-icon" data-client={id}>
    {(id==='cli'||id==='other') &&
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d={strokes[id]}/>
      </svg>}
  </span>
}
