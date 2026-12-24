import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { accountId, getAuth } from '../../../lib/auth'
import { requireAccount, checkOrigin } from '../../../lib/account-request'
import { apiError, json, readJson } from '../../../lib/api-http'
import { db, StudioError } from '../../../lib/server'
import { examples } from '../../../lib/pack-examples'
import { kinds, type CreatorPack, type PackView } from '../../../lib/creator-packs'
import { samples } from '../../../lib/shot-catalog'

const packId=z.union([z.uuid(),z.string().refine(id=>examples.some(p=>p.id===id))])
const shot=z.string().refine(id=>samples.some(s=>s.id===id))
const visibility=z.enum(['public','unlisted','private'])
const resource=z.strictObject({kind:z.enum(kinds),title:z.string().trim().min(1).max(80),body:z.string().trim().min(1).max(2000),
  track:z.enum(['glass','pulse','tide']).optional()
}).refine(r=>{
  if(r.track&&r.kind!=='audio')return false
  if(r.kind!=='link')return true
  try{const u=new URL(r.body);return u.protocol==='https:'&&!u.username&&!u.password}catch{return false}
})
const action=z.discriminatedUnion('action',[
  z.strictObject({action:z.literal('create'),title:z.string().trim().min(1).max(64),
    author:z.string().regex(/^[a-zA-Z0-9_]{2,24}$/).refine(a=>!['esquisse','lumen'].includes(a.toLowerCase())),
    description:z.string().trim().max(220),visibility:visibility.default('unlisted'),affiliate:z.boolean().default(false),
    resources:z.array(resource).max(16).default([]),cover:shot.optional(),remixable:z.boolean().default(false),source:packId.optional(),
    items:z.array(z.strictObject({shot,prompt:z.string().trim().min(1).max(1200)}))
      .max(6).refine(items=>new Set(items.map(i=>i.shot)).size===items.length)}).refine(v=>v.items.length+v.resources.length>0),
  z.strictObject({action:z.literal('visibility'),id:z.uuid(),visibility}),
  z.strictObject({action:z.literal('favorite'),id:packId,enabled:z.boolean()}),
  z.strictObject({action:z.literal('follow'),id:packId,enabled:z.boolean()}),
  z.strictObject({action:z.literal('begin'),id:packId}),
  z.strictObject({action:z.literal('import'),id:packId,intent:z.uuid().optional()}),
  z.strictObject({action:z.literal('share'),id:z.uuid(),shared:z.boolean()})
])

let initialized:ReturnType<typeof db>|undefined
function store(){
  const sql=db()
  if(initialized===sql)return sql
  sql.exec(`CREATE TABLE IF NOT EXISTS creator_packs (
    id TEXT PRIMARY KEY,owner TEXT NOT NULL,content TEXT NOT NULL,shared INTEGER NOT NULL DEFAULT 1);
    CREATE INDEX IF NOT EXISTS packs_owner ON creator_packs(owner);
    CREATE TABLE IF NOT EXISTS pack_imports (
    owner TEXT NOT NULL,pack TEXT NOT NULL,PRIMARY KEY(owner,pack));
    CREATE INDEX IF NOT EXISTS imports_pack ON pack_imports(pack);
    CREATE TABLE IF NOT EXISTS pack_intents (token TEXT PRIMARY KEY,pack TEXT NOT NULL,started INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS pack_referrals_preview (
    customer TEXT PRIMARY KEY,partner TEXT NOT NULL,pack TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS referrals_pack ON pack_referrals_preview(pack);
    CREATE TABLE IF NOT EXISTS pack_listing(pack TEXT PRIMARY KEY,listed INTEGER NOT NULL,affiliate INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS pack_stars(user TEXT,pack TEXT,created INTEGER,PRIMARY KEY(user,pack));
    CREATE INDEX IF NOT EXISTS stars_pack ON pack_stars(pack,created);
    CREATE TABLE IF NOT EXISTS pack_follows(user TEXT,creator TEXT,PRIMARY KEY(user,creator));
    CREATE TABLE IF NOT EXISTS pack_activity(user TEXT,pack TEXT,created INTEGER,PRIMARY KEY(user,pack));
    CREATE INDEX IF NOT EXISTS activity_pack ON pack_activity(pack,created);`)
  for(const pack of examples){
    sql.prepare(`INSERT INTO creator_packs(id,owner,content) VALUES (?,?,?)
      ON CONFLICT(id) DO UPDATE SET content=excluded.content WHERE creator_packs.content!=excluded.content`)
      .run(pack.id,'demo:'+pack.author,JSON.stringify({...pack,remixable:true}))
    sql.prepare('INSERT OR IGNORE INTO pack_listing VALUES (?,1,?)').run(pack.id,Number(pack.id==='lumen'))
  }
  initialized=sql
  return sql
}

// Account IDs and raw engagement records are never sent to the browser.
function readPacks(sql:ReturnType<typeof store>,user:string|null,scope:'catalog'|'library'|'detail',id=''){
  const where=scope==='detail'?'p.id=$id AND (p.shared=1 OR p.owner=$user OR i.owner IS NOT NULL)':
    scope==='catalog'?'p.shared=1 AND l.listed=1':
    'p.owner=$user OR i.owner IS NOT NULL OR (p.shared=1 AND s.user IS NOT NULL)'
  const rows=sql.prepare(`SELECT p.*,l.listed,l.affiliate,i.owner IS NOT NULL AS saved,
      s.user IS NOT NULL AS favorite,f.user IS NOT NULL AS following,
      (SELECT COUNT(*) FROM pack_activity WHERE pack=p.id AND created>$week)
        +(SELECT COUNT(*) FROM pack_stars WHERE pack=p.id AND created>$week) AS activity,
      CASE WHEN p.owner=$user THEN (SELECT COUNT(*) FROM pack_imports WHERE pack=p.id) END AS imports,
      CASE WHEN p.owner=$user THEN (SELECT COUNT(*) FROM pack_referrals_preview WHERE pack=p.id) END AS referrals
    FROM creator_packs p LEFT JOIN pack_listing l ON l.pack=p.id
    LEFT JOIN pack_imports i ON i.pack=p.id AND i.owner=$user
    LEFT JOIN pack_stars s ON s.pack=p.id AND s.user=$user
    LEFT JOIN pack_follows f ON f.creator=p.owner AND f.user=$user
    WHERE ${where} ORDER BY p.rowid DESC`).all({$user:user,$week:Date.now()-604800000,...(scope==='detail'?{$id:id}:{})})
  return rows.map(row=>{
    const mine=row.owner===user
    const view:PackView={
      pack:JSON.parse(String(row.content)),mine,shared:!!row.shared,saved:!!row.saved,
      visibility:!row.shared?'private':row.listed?'public':'unlisted',affiliate:!!row.affiliate,
      favorite:!!row.favorite,following:!!row.following,activity:Number(row.activity),
      ...(mine?{imports:Number(row.imports),referrals:Number(row.referrals)}:{})
    }
    return {view,owner:String(row.owner)}
  })
}

function lookup(sql:ReturnType<typeof store>,id:string,user:string|null){
  const first=readPacks(sql,user,'detail',id)[0]
  if(!first)throw new StudioError(404,'This pack is unavailable.')
  return first
}

export async function GET(request:Request){
  try{
    const params=new URL(request.url).searchParams
    const id=params.get('id')
    if(id!==null)return json(lookup(store(),packId.parse(id),await accountId(request)).view)
    const catalog=params.has('catalog')
    const user=catalog?await accountId(request):await requireAccount(request)
    return json(readPacks(store(),user,catalog?'catalog':'library').map(row=>row.view))
  }catch(e){return apiError(e)}
}

const hour=3600000
export async function POST(request:Request){
  try{
    checkOrigin(request)
    const input=action.parse(await readJson(request,180000))
    const sql=store()
    if(input.action==='begin'){
      if(!lookup(sql,input.id,null).view.affiliate)return json({})
      const intent=randomUUID()
      sql.prepare('DELETE FROM pack_intents WHERE started<?').run(Date.now()-hour)
      sql.prepare('INSERT INTO pack_intents VALUES (?,?,?)').run(intent,input.id,Date.now())
      return json({intent})
    }
    const user=await requireAccount(request)
    if(input.action==='create'){
      const {title,author,description,items,resources,cover}=input
      const pack:CreatorPack={id:randomUUID(),title,author,description,items,resources,cover,remixable:input.remixable}
      sql.exec('BEGIN IMMEDIATE')
      try{
        if(input.source){
          const {view}=lookup(sql,input.source,user)
          if(view.visibility!=='public'||!view.pack.remixable)throw new StudioError(403,'Remix unavailable.')
          pack.source={author:view.pack.author,title:view.pack.title}
        }
        sql.prepare('INSERT INTO creator_packs(id,owner,content,shared) VALUES (?,?,?,?)')
          .run(pack.id,user,JSON.stringify(pack),Number(input.visibility!=='private'))
        sql.prepare('INSERT INTO pack_listing VALUES (?,?,?)').run(pack.id,Number(input.visibility==='public'),Number(input.affiliate))
        sql.exec('COMMIT')
      }catch(error){sql.exec('ROLLBACK');throw error}
      return json(lookup(sql,pack.id,user).view,201)
    }
    if(input.action==='share'||input.action==='visibility'){
      const mode=input.action==='visibility'?input.visibility:input.shared?'unlisted':'private'
      sql.exec('BEGIN IMMEDIATE')
      try{
        if(!sql.prepare('UPDATE creator_packs SET shared=? WHERE id=? AND owner=?').run(Number(mode!=='private'),input.id,user).changes)
          throw new StudioError(404,'This pack is unavailable.')
        sql.prepare(`INSERT INTO pack_listing VALUES (?,?,0) ON CONFLICT(pack) DO UPDATE SET listed=excluded.listed`)
          .run(input.id,Number(mode==='public'))
        sql.exec('COMMIT')
      }catch(error){sql.exec('ROLLBACK');throw error}
      return json(lookup(sql,input.id,user).view)
    }
    if(input.action==='follow'||input.action==='favorite'){
      const {owner,view}=lookup(sql,input.id,user)
      if(input.action==='follow'){
        if(view.mine)throw new StudioError(400,'Cannot follow yourself.')
        if(input.enabled)sql.prepare('INSERT OR IGNORE INTO pack_follows VALUES (?,?)').run(user,owner)
        else sql.prepare('DELETE FROM pack_follows WHERE user=? AND creator=?').run(user,owner)
      }else if(input.enabled)sql.prepare('INSERT OR IGNORE INTO pack_stars VALUES (?,?,?)').run(user,input.id,Date.now())
      else sql.prepare('DELETE FROM pack_stars WHERE user=? AND pack=?').run(user,input.id)
      return json(lookup(sql,input.id,user).view)
    }
    const session=input.intent?await (await getAuth(request)).api.getSession({headers:request.headers}):null
    sql.exec('BEGIN IMMEDIATE')
    try{
      const {view,owner}=lookup(sql,input.id,user)
      if(!view.mine&&!view.saved){
        sql.prepare('INSERT INTO pack_imports VALUES (?,?)').run(user,input.id)
        sql.prepare('INSERT OR IGNORE INTO pack_activity VALUES (?,?,?)').run(user,input.id,Date.now())
        // Simulate first-touch attribution only for accounts created after the guest's import click.
        if(view.affiliate&&input.intent&&session?.user.id===user){
          const intent=sql.prepare('DELETE FROM pack_intents WHERE token=? AND pack=? RETURNING started').get(input.intent,input.id)
          if(intent&&Number(intent.started)>=Date.now()-hour&&Number(intent.started)<=new Date(session.user.createdAt).getTime())
            sql.prepare('INSERT OR IGNORE INTO pack_referrals_preview VALUES (?,?,?)').run(user,owner,input.id)
        }
      }
      const result=lookup(sql,input.id,user).view
      sql.exec('COMMIT')
      return json(result)
    }catch(error){sql.exec('ROLLBACK');throw error}
  }catch(e){return apiError(e)}
}
