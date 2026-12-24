import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { accountId } from '../../../../lib/auth'
import { requireAccount } from '../../../../lib/account-request'
import { apiError, json, readJson } from '../../../../lib/api-http'
import { db, StudioError } from '../../../../lib/server'
import { samples } from '../../../../lib/shot-catalog'

function comments(request:Request){
  const shot=new URL(request.url).searchParams.get('shot')
  if(!shot||!samples.some(s=>s.id===shot))throw new StudioError(404,'Unknown public shot.')
  const sql=db()
  sql.exec(`CREATE TABLE IF NOT EXISTS shot_comments (
    id TEXT PRIMARY KEY,shot TEXT NOT NULL, owner TEXT NOT NULL, author TEXT NOT NULL, body TEXT NOT NULL, created INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS shot_comments_created ON shot_comments(shot,created);
  CREATE INDEX IF NOT EXISTS shot_comments_owner ON shot_comments(owner,created);`)
  return {sql,shot,read:(owner:string|null)=>json(sql.prepare(
    'SELECT id,author,body,created,owner=? AS mine FROM shot_comments WHERE shot=? ORDER BY created DESC LIMIT 100'
  ).all(owner,shot).map(row=>({...row,mine:Boolean(row.mine)})))}
}

export async function GET(request:Request){
  try{return comments(request).read(await accountId(request))}
  catch(error){return apiError(error)}
}

const action=z.union([z.strictObject({body:z.string().trim().min(1).max(1000)}),z.strictObject({remove:z.uuid()})])
export async function POST(request:Request){
  try{
    const owner=await requireAccount(request)
    const input=action.parse(await readJson(request,6000))
    const {sql,shot,read}=comments(request)
    if('remove' in input){
      if(!sql.prepare('DELETE FROM shot_comments WHERE id=? AND shot=? AND owner=?').run(input.remove,shot,owner).changes)
        throw new StudioError(404,'Comment unavailable.')
    }else{
      const recent=sql.prepare('SELECT COUNT(*) AS n FROM shot_comments WHERE owner=? AND created>?').get(owner,Date.now()-60000)
      if(Number(recent?.n)>=10)throw new StudioError(429,'Please wait a minute before commenting again.')
      const author=String(sql.prepare('SELECT author FROM shot_comments WHERE owner=? LIMIT 1').get(owner)?.author??'Creator '+randomUUID().slice(0,8))
      sql.prepare('INSERT INTO shot_comments VALUES (?,?,?,?,?,?)').run(randomUUID(),shot,owner,author,input.body,Date.now())
    }
    return read(owner)
  }catch(error){return apiError(error)}
}
