import {DatabaseSync} from 'node:sqlite'
import {createHash} from 'node:crypto'
import path from 'node:path'
import {studioReport} from './studio-report'
import {usdMicros} from './muse-costs'
import {z} from 'zod'

export function initializeOperations(db:DatabaseSync) {
  db.exec(`CREATE TABLE IF NOT EXISTS operator_entries (
    id TEXT PRIMARY KEY, label TEXT NOT NULL, created INTEGER NOT NULL,
    expense_micros INTEGER CHECK(expense_micros>0),
    closed INTEGER NOT NULL DEFAULT 0 CHECK(closed IN (0,1))
  ) STRICT`)
}

const entry=z.object({id:z.uuid(),label:z.string().trim().min(1).max(120)})
const command=z.discriminatedUnion('action',[
  entry.extend({action:z.literal('task')}),
  entry.extend({action:z.literal('expense'),amount:z.string().regex(/^\d{1,7}([.,]\d{1,2})?$/)}),
  z.object({action:z.literal('state'),id:z.uuid(),closed:z.enum(['1','0'])})
])

export function updateOperations(db:DatabaseSync,form:FormData) {
  const input=command.safeParse(Object.fromEntries(form))
  if(!input.success) return false
  const data=input.data
  if(data.action==='state')
    return db.prepare('UPDATE operator_entries SET closed=? WHERE id=?').run(Number(data.closed),data.id).changes===1
  const amount=data.action==='expense'?usdMicros(data.amount.replace(',','.')):null
  if(data.action==='expense' && !amount) return false
  db.prepare('INSERT INTO operator_entries(id,label,created,expense_micros) VALUES (?,?,?,?) ON CONFLICT(id) DO NOTHING')
    .run(data.id,data.label,Date.now(),amount)
  return true
}

function alias(id:string) {
  return createHash('sha256').update(id).digest('hex').slice(0,8)
}

export function operationsReport(db:DatabaseSync) {
  initializeOperations(db)
  const report=studioReport(db)
  const files=db.prepare(`SELECT j.id, o.user_id AS owner, json_extract(j.receipt,'$.createdAt') AS created,
    json_extract(j.receipt,'$.model') AS model,json_extract(j.receipt,'$.simulated') AS simulated,
    1+coalesce(json_array_length(j.receipt,'$.variations'),0) AS images
    FROM jobs j LEFT JOIN render_owners o ON o.quote_id=j.id ORDER BY created DESC`).all() as
    {id:string;owner:string|null;created:string;model:string;simulated:number;images:number}[]
  const activity=new Map<string,{images:number;last:string;days:Set<string>;models:Set<string>}>()
  const renders=files.map(({owner,id,...row})=>{
    if(owner) {
      const current=activity.get(owner) ?? {images:0,last:row.created,days:new Set<string>(),models:new Set<string>()}
      current.images+=row.images
      current.days.add(row.created.slice(0,10))
      current.models.add(row.model)
      activity.set(owner,current)
    }
    return {...row,id:id.slice(0,8),account:owner?alias(owner):'Invité'}
  })
  const accounts=new DatabaseSync(path.resolve(process.env.ESQUISSE_DATA_DIR || '.esquisse','accounts.sqlite'),{readOnly:true})
  try {
    const now=Date.now()
    const day=86400000
    let eligible=0,returning=0
    const users=accounts.prepare('SELECT id,createdAt FROM user ORDER BY createdAt DESC').all().map(row=>{
      const created=new Date(String(row.createdAt)).toISOString()
      const stats=activity.get(String(row.id))
      const signupDay=Date.parse(created.slice(0,10))
      if(now>=signupDay+8*day){
        eligible++
        if(stats?.days.has(new Date(signupDay+7*day).toISOString().slice(0,10)))returning++
      }
      return {account:alias(String(row.id)),created,images:stats?.images??0,last:stats?.last,models:[...stats?.models??[]]}
    })
    const payments=db.prepare("SELECT coalesce(sum(cents-refunded),0) AS net FROM studio_orders WHERE mode='live' AND paid IS NOT NULL").get()!
    const entries=db.prepare('SELECT id,label,created,expense_micros AS expense,closed FROM operator_entries ORDER BY created DESC').all() as
      {id:string;label:string;created:number;expense:number|null;closed:number}[]
    // SQLite returns null-prototype rows. React requires plain objects.
    return {...report,library:{...report.library},users,renders,entries:entries.map(row=>({...row})),now,
      returning,eligible,netDeposits:Number(payments.net)*10000}
  } finally {accounts.close()}
}
export type OperationsReport=ReturnType<typeof operationsReport>
