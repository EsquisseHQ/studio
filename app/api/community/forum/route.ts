import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { accountId } from '../../../../lib/auth'
import { requireAccount } from '../../../../lib/account-request'
import { apiError, json, readJson } from '../../../../lib/api-http'
import { db, StudioError } from '../../../../lib/server'
import { samples } from '../../../../lib/shot-catalog'
import { defaults, type Message, type Thread } from '../../../../lib/community-forum'

const text=z.string().trim().min(1).max(3000)
const target=z.string().min(1).max(64)
const name=z.string().trim().regex(/^[A-Za-z0-9_]{3,24}$/)
const action=z.discriminatedUnion('action',[
  z.strictObject({action:z.literal('create'),name,description:z.string().trim().min(1).max(240)}),
  z.strictObject({action:z.literal('edit'),description:z.string().trim().min(1).max(240),rules:z.string().trim().max(1200)}),
  z.strictObject({action:z.literal('join'),name,joined:z.boolean()}),
  z.strictObject({action:z.literal('post'),title:z.string().trim().min(1).max(140),body:text,
    shot:z.string().refine(id=>!id||samples.some(s=>s.id===id)).optional()}),
  z.strictObject({action:z.literal('reply'),id:target,body:text}),
  z.strictObject({action:z.literal('vote'),id:target,value:z.union([z.literal(-1),z.literal(0),z.literal(1)])}),
  z.strictObject({action:z.literal('delete'),id:target})
])

function store(){
  const sql=db()
  sql.exec(`
    CREATE TABLE IF NOT EXISTS forum_communities(
      name TEXT PRIMARY KEY COLLATE NOCASE, description TEXT NOT NULL, owner TEXT, created INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS forum_rules(
      community TEXT PRIMARY KEY COLLATE NOCASE REFERENCES forum_communities(name), rules TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS forum_members(
      community TEXT COLLATE NOCASE REFERENCES forum_communities(name), owner TEXT NOT NULL,
      PRIMARY KEY(community,owner)
    );
    CREATE TABLE IF NOT EXISTS forum_messages(
      id TEXT PRIMARY KEY, parent TEXT REFERENCES forum_messages(id) ON DELETE CASCADE,
      owner TEXT, author TEXT NOT NULL, topic TEXT, title TEXT, body TEXT NOT NULL, created INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS forum_topic ON forum_messages(topic,created);
    CREATE INDEX IF NOT EXISTS forum_parent ON forum_messages(parent,created);
    CREATE INDEX IF NOT EXISTS forum_owner ON forum_messages(owner,created);
    CREATE TABLE IF NOT EXISTS forum_shots(
      thread TEXT PRIMARY KEY REFERENCES forum_messages(id) ON DELETE CASCADE, shot TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS forum_votes(
      thread TEXT REFERENCES forum_messages(id) ON DELETE CASCADE, owner TEXT NOT NULL,
      value INTEGER NOT NULL CHECK(value IN(-1,1)), PRIMARY KEY(thread,owner)
    );
  `)
  const init=sql.prepare('INSERT OR IGNORE INTO forum_communities(name,description,created) VALUES (?,?,0)')
  for(const [name,description] of defaults)init.run(name,description)
  const seed=sql.prepare("INSERT OR IGNORE INTO forum_messages (id,author,topic,title,body,created) VALUES (?,'Esquisse',?,?,?,0)")
  seed.run('loop','Workflows','How do you make a video loop seamlessly?','Share a first-frame trick, an edit or a camera move that hides the cut.')
  seed.run('light','Feedback','Which shot would you relight?','Pick a shot from the gallery and describe one change you would make to the lighting.')
  seed.run('compare','Models','What do you look for when comparing image models?','How do you test whether two models can follow the same brief?')
  sql.exec("INSERT OR IGNORE INTO forum_shots VALUES ('light','coupe')")
  return sql
}

type Store=ReturnType<typeof db>
function destination(sql:Store,params:URLSearchParams){
  const value=params.get('community')
  if(value===null)return null
  const community=sql.prepare('SELECT name FROM forum_communities WHERE name=?').get(name.parse(value))
  if(!community)throw new StudioError(404,'Community not found.')
  return String(community.name)
}

function feed(sql:Store,owner:string|null,params:URLSearchParams,topic:string|null){
  const rows=sql.prepare(`SELECT m.id,m.title,m.topic,s.shot,m.body,m.author,m.created,m.owner IS ? AND m.owner IS NOT NULL AS mine,
    COALESCE(SUM(v.value),0) AS score,COALESCE(MAX(CASE WHEN v.owner=? THEN v.value END),0) AS vote
    FROM forum_messages m LEFT JOIN forum_shots s ON s.thread=m.id LEFT JOIN forum_votes v ON v.thread=m.id
    WHERE m.parent IS NULL AND (? IS NULL OR m.topic=?)
    GROUP BY m.id ORDER BY m.created DESC,m.rowid ASC LIMIT 100`).all(owner,owner,topic,topic)
  const replies=sql.prepare('SELECT id,body,author,created,owner=? AS mine FROM forum_messages WHERE parent=? ORDER BY created LIMIT 200')
  const threads=rows.map(row=>({...row,mine:Boolean(row.mine),replies:replies.all(owner,row.id).map(r=>({...r,mine:Boolean(r.mine)} as Message))} as Thread))
  if(params.get('view')!=='board')return json(threads)
  const communities=sql.prepare(`SELECT c.name,c.description,c.owner=? AS mine,
    COALESCE((SELECT rules FROM forum_rules WHERE community=c.name),'') AS rules,
    (SELECT COUNT(*) FROM forum_members WHERE community=c.name) AS members,
    EXISTS(SELECT 1 FROM forum_members WHERE community=c.name AND owner=?) AS joined,
    (SELECT COUNT(*) FROM forum_messages WHERE topic=c.name AND parent IS NULL) AS posts
    FROM forum_communities c ORDER BY c.created DESC,c.rowid`).all(owner,owner)
    .map(c=>({...c,mine:Boolean(c.mine),joined:Boolean(c.joined)}))
  const alias=owner?sql.prepare('SELECT author FROM forum_messages WHERE owner=? LIMIT 1').get(owner)?.author:null
  return json({threads,communities,alias:alias??null})
}

export async function GET(request:Request){
  try{
    const sql=store(),params=new URL(request.url).searchParams
    return feed(sql,await accountId(request),params,destination(sql,params))
  }
  catch(error){return apiError(error)}
}

export async function POST(request:Request){
  try{
    const owner=await requireAccount(request)
    const input=action.parse(await readJson(request,16000))
    const sql=store()
    const params=new URL(request.url).searchParams
    const topic=destination(sql,params)
    if(input.action==='create'){
      const recent=sql.prepare('SELECT COUNT(*) AS n FROM forum_communities WHERE owner=? AND created>?').get(owner,Date.now()-60000)
      if(Number(recent?.n)>=5)throw new StudioError(429,'Please wait a minute before creating another community.')
      sql.exec('SAVEPOINT new_community')
      try{
        const added=sql.prepare('INSERT OR IGNORE INTO forum_communities VALUES (?,?,?,?)').run(input.name,input.description,owner,Date.now())
        if(!added.changes)throw new StudioError(409,'This community name is already taken.')
        sql.prepare('INSERT INTO forum_members VALUES (?,?)').run(input.name,owner)
        sql.exec('RELEASE new_community')
      }catch(error){
        sql.exec('ROLLBACK TO new_community; RELEASE new_community')
        throw error
      }
    }else if(input.action==='edit'){
      if(!topic||!sql.prepare('SELECT 1 FROM forum_communities WHERE name=? AND owner=?').get(topic,owner))
        throw new StudioError(403,'Only the community owner can edit this page.')
      sql.prepare('UPDATE forum_communities SET description=? WHERE name=?').run(input.description,topic)
      sql.prepare('INSERT OR REPLACE INTO forum_rules VALUES (?,?)').run(topic,input.rules)
    }else if(input.action==='join'){
      const row=sql.prepare('SELECT owner FROM forum_communities WHERE name=?').get(input.name)
      if(!row)throw new StudioError(404,'Community not found.')
      if(row.owner===owner&&!input.joined)throw new StudioError(409,'You own this community.')
      if(input.joined)sql.prepare('INSERT OR IGNORE INTO forum_members VALUES (?,?)').run(input.name,owner)
      else sql.prepare('DELETE FROM forum_members WHERE community=? AND owner=?').run(input.name,owner)
    }else if(input.action==='delete'){
      const result=sql.prepare('DELETE FROM forum_messages WHERE id=? AND owner=?').run(input.id,owner)
      if(!result.changes)throw new StudioError(404,'Message not found.')
    }else{
      if(input.action==='post'&&!topic)throw new StudioError(400,'Open a community before posting.')
      if(input.action!=='post'&&!sql.prepare('SELECT 1 FROM forum_messages WHERE id=? AND parent IS NULL').get(input.id))
        throw new StudioError(404,'This discussion is no longer available.')
      if(input.action==='vote'){
        if(input.value===0)sql.prepare('DELETE FROM forum_votes WHERE thread=? AND owner=?').run(input.id,owner)
        else sql.prepare('INSERT INTO forum_votes VALUES (?,?,?) ON CONFLICT(thread,owner) DO UPDATE SET value=excluded.value')
          .run(input.id,owner,input.value)
      }else{
        const recent=sql.prepare('SELECT COUNT(*) AS n FROM forum_messages WHERE owner=? AND created>?').get(owner,Date.now()-60000)
        if(Number(recent?.n)>=10)throw new StudioError(429,'Please wait a minute before posting again.')
        if(input.action==='reply'&&Number(sql.prepare('SELECT COUNT(*) AS n FROM forum_messages WHERE parent=?').get(input.id)?.n)>=200)
          throw new StudioError(409,'This discussion is full.')
        const author=String(sql.prepare('SELECT author FROM forum_messages WHERE owner=? LIMIT 1').get(owner)?.author??'Creator '+randomUUID().slice(0,8))
        const id=randomUUID()
        sql.prepare('INSERT INTO forum_messages (id,parent,owner,author,topic,title,body,created) VALUES (?,?,?,?,?,?,?,?)')
          .run(id,input.action==='reply'?input.id:null,owner,author,input.action==='post'?topic:null,
            input.action==='post'?input.title:null,input.body,Date.now())
        if(input.action==='post'&&input.shot)sql.prepare('INSERT INTO forum_shots VALUES (?,?)').run(id,input.shot)
      }
    }
    return feed(sql,owner,params,topic)
  }catch(error){return apiError(error)}
}
