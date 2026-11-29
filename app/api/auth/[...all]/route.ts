import { getAuth, googleEnabled } from '../../../../lib/auth'

export const runtime = 'nodejs'
async function handle(request: Request) {
  if (request.method === 'GET' && new URL(request.url).pathname === '/api/auth/providers')
    return Response.json({google:googleEnabled()}, {headers:{'Cache-Control':'no-store'}})
  try { return await (await getAuth(request)).handler(request) }
  catch { return Response.json({message:'Account service unavailable. Check the server configuration.'}, {status:503}) }
}
export { handle as GET, handle as POST }
