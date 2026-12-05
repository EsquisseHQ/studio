import { accountId, authOrigin } from '../../../lib/auth'
import { connectorProfiles } from '../../../lib/connector-profiles'

const api='https://api.pipedream.com/v1'
function reply(body:object,status=200) {
  return Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}})
}
function configured() {
  return Boolean(process.env.PIPEDREAM_CLIENT_ID && process.env.PIPEDREAM_CLIENT_SECRET && process.env.PIPEDREAM_PROJECT_ID)
}
async function provider(path:string,headers:Record<string,string>,body?:object) {
  const res=await fetch(api+path,{
    method:body?'POST':'GET',headers:{...headers,'Content-Type':'application/json'},
    body:body?JSON.stringify(body):undefined,cache:'no-store',signal:AbortSignal.timeout(10000)
  })
  if(!res.ok) throw Error('Provider request failed')
  return res.json()
}
async function providerHeaders(scope:string) {
  const token=await provider('/oauth/token',{},{
    grant_type:'client_credentials',client_id:process.env.PIPEDREAM_CLIENT_ID,
    client_secret:process.env.PIPEDREAM_CLIENT_SECRET,scope
  })
  if(typeof token.access_token!=='string') throw Error('Missing access token')
  return {Authorization:'Bearer '+token.access_token,'x-pd-environment':process.env.PIPEDREAM_PROJECT_ENVIRONMENT || 'development'}
}
const projectPath=()=>'/connect/'+encodeURIComponent(process.env.PIPEDREAM_PROJECT_ID!)

export async function GET(request:Request) {
  if(!configured()) return reply({apps:[]})
  try {
    const user=await accountId(request)
    if(!user) return reply({apps:[]})
    const headers=await providerHeaders('connect:accounts:read')
    const accounts=await provider(projectPath()+'/users/'+encodeURIComponent(user)+'/accounts?include_credentials=false',headers)
    if(!Array.isArray(accounts)) throw Error('Invalid accounts')
    const slugs=new Set(accounts.filter(item=>item?.healthy && !item.dead).map(item=>item.app?.name_slug))
    return reply({apps:Object.keys(connectorProfiles).filter(name=>slugs.has(connectorProfiles[name].slug))})
  } catch {return reply({error:'Connected accounts could not be refreshed.'},502)}
}

export async function POST(request:Request) {
  try {
    const origin=authOrigin(request)
    if(request.headers.get('origin')!==origin) return reply({error:'Invalid request origin.'},403)
    if(!configured()) return reply({error:'Account authorization is not configured for this studio. You can save the app to your library.'},503)
    const user=await accountId(request)
    if(!user) return reply({error:'Sign in to Esquisse to connect an account.'},401)
    const payload=await request.json().catch(()=>null)
    const slug=typeof payload?.name==='string' && Object.hasOwn(connectorProfiles,payload.name) && connectorProfiles[payload.name].slug
    if(!slug) return reply({error:'Account authorization is unavailable for this app.'},400)
    const headers=await providerHeaders('connect:apps:* connect:tokens:create')
    const app=await provider('/connect/apps/'+encodeURIComponent(slug),headers)
    if(!app.data?.id) throw Error('Missing app')
    const token=await provider(projectPath()+'/tokens',headers,{
      external_user_id:user,app_id:app.data.id,allowed_origins:[origin],expires_in:600,
      scope:'connect:apps:* connect:accounts:read connect:accounts:write',
      success_redirect_uri:origin+'/agent?view=connectors&tab=my',
      error_redirect_uri:origin+'/agent?view=connectors&connection=cancelled'
    })
    const url=new URL(token.connect_link_url)
    if(url.protocol!=='https:' || !['pipedream.com','connect.pipedream.com'].includes(url.hostname)) throw Error('Invalid connection link')
    url.searchParams.set('app',slug)
    return reply({url:url.href})
  } catch {return reply({error:'Authorization could not start. Try again in a moment.'},502)}
}
