#!/usr/bin/env node
// Internal smoke test client for the draft endpoint. Requires Node.js 24+.
const [studio,type,...words] = process.argv.slice(2)
if (!studio || !type || !words.length) {
  console.error('Usage: node esquisse.mjs <studio-url> <image|video|speech|music> "Your prompt"')
  process.exitCode = studio === '--help' ? 0 : 1
} else {
  try {
    const endpoint = new URL('/api/mcp',studio)
    const headers = {'Content-Type':'application/json',Accept:'application/json, text/event-stream'}
    async function send(id,method,params) {
      const response = await fetch(endpoint,{method:'POST',headers,body:JSON.stringify({jsonrpc:'2.0',id,method,params})})
      if (!response.ok) throw Error('Studio returned HTTP '+response.status)
      if (id === undefined) return
      const {result,error} = await response.json()
      if (error) throw Error(error.message)
      return result
    }
    const init = await send(1,'initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'esquisse-cli',version:'0.1.0'}})
    headers['MCP-Protocol-Version']=init.protocolVersion
    await send(undefined,'notifications/initialized')
    const result = await send(2,'tools/call',{name:'create_draft',arguments:{type,prompt:words.join(' ')}})
    if (result.isError) throw Error(result.content[0].text)
    console.log(result.content[0].text)
  } catch (error) {
    console.error(error.message)
    process.exitCode=1
  }
}
