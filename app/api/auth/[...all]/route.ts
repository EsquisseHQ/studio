import { getAuth, googleEnabled, mailEnabled } from '../../../../lib/auth'

export const runtime = 'nodejs'
async function handle(request: Request) {
  if (request.method === 'GET' && new URL(request.url).pathname === '/api/auth/providers')
    return Response.json({google:googleEnabled(),mail:mailEnabled(),deletion:true}, {headers:{'Cache-Control':'no-store'}})
  if(request.method==='POST' && new URL(request.url).pathname.endsWith('/delete-user')){
    const body=await request.clone().json().catch(()=>null)
    if(!body?.password || typeof body.password!=='string')return Response.json({message:'Password required.'},{status:400})
  }
  try { return await (await getAuth(request)).handler(request) }
  catch { return Response.json({message:'Account service unavailable. Check the server configuration.'}, {status:503}) }
}
export { handle as GET, handle as POST }
