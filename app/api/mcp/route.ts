import {z} from 'zod'
import {draftLink, draftTypes} from '../../../lib/studio-drafts'

// Stateless Streamable HTTP. No credentials, account access or generation calls.
const versions = ['2025-11-25','2025-06-18','2025-03-26']
const message = z.object({
  jsonrpc:z.literal('2.0'), id:z.union([z.string(),z.number().int()]).optional(),
  method:z.string(), params:z.record(z.string(),z.unknown()).optional()
})
const args = z.strictObject({
  type:z.enum(draftTypes), prompt:z.string().trim().min(1).max(2000).refine(s=>s.isWellFormed())
})
const tool = {
  name:'create_draft', title:'Prepare an Esquisse draft',
  description:'Return an editable Studio link for an image, video, speech or music prompt. For speech, use the exact spoken script. No generation or spending. The URL contains the prompt.',
  inputSchema:{type:'object',properties:{type:{type:'string',enum:draftTypes},prompt:{type:'string',minLength:1,maxLength:2000}},required:['type','prompt'],additionalProperties:false},
  annotations:{readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false}
}

function originFor(request:Request) {
  const host = request.headers.get('host') ?? ''
  const configured = process.env.ESQUISSE_PUBLIC_ORIGIN
  if (/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host)) return new URL(request.url).protocol+'//'+host
  if (configured && new URL(configured).host === host) return new URL(configured).origin
}

export async function POST(request:Request) {
  const origin = originFor(request)
  if (!origin || (request.headers.has('origin') && request.headers.get('origin') !== origin)) return new Response(null,{status:403})
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return new Response(null,{status:415})
  const version = request.headers.get('mcp-protocol-version')
  if (version && !versions.includes(version)) return new Response(null,{status:400})
  const input = message.safeParse(await request.json().catch(()=>null))
  if (!input.success) return Response.json({jsonrpc:'2.0',id:null,error:{code:-32600,message:'Invalid request'}},{status:400})
  const {id,method,params} = input.data
  if (id === undefined) return new Response(null,{status:202})
  const ok = (result:object) => Response.json({jsonrpc:'2.0',id,result})
  const fail = (code:number,message:string) => Response.json({jsonrpc:'2.0',id,error:{code,message}})
  switch (method) {
    case 'initialize':
      return ok({
        protocolVersion:versions.find(v=>v===params?.protocolVersion) ?? versions[0],
        capabilities:{tools:{}}, serverInfo:{name:'esquisse',version:'0.1.0'}
      })
    case 'ping': return ok({})
    case 'tools/list': return ok({tools:[tool]})
    case 'tools/call': {
      if (params?.name!==tool.name) return fail(-32602,'Unknown tool')
      const parsed = args.safeParse(params.arguments)
      if (!parsed.success) return ok({isError:true,content:[{type:'text',text:'Choose image, video, speech or music and provide a prompt of 1–2000 characters.'}]})
      const {type,prompt} = parsed.data
      return ok({content:[{type:'text',text:origin+draftLink(type,prompt)}]})
    }
    default: return fail(-32601,'Method not found')
  }
}
