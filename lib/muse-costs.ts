import type {DatabaseSync} from 'node:sqlite'

// Each ToAPIs task produces at most one image. Its bill can outlive a failed
// download, and the same quote may have both delivered and undelivered tasks.
const initialized=new WeakSet<DatabaseSync>()
export function initializeMuseCosts(db:DatabaseSync) {
  if(initialized.has(db)) return
  db.exec(`CREATE TABLE IF NOT EXISTS muse_costs (
    quote_id TEXT NOT NULL REFERENCES quotes(id),
    slot INTEGER NOT NULL CHECK(slot BETWEEN 1 AND 4),
    task_id TEXT UNIQUE,
    status TEXT NOT NULL CHECK(status IN ('pending','settled','refunded','unsent')),
    usd_micros INTEGER CHECK(usd_micros >= 0),
    PRIMARY KEY (quote_id,slot)
  ) STRICT`)
  initialized.add(db)
}

export type TaskBill = {status?:string;cost_usd?:string}

// Never round a malformed or higher precision charge into a confirmed zero.
export function usdMicros(value:unknown) {
  if(typeof value!=='string' || !/^\d{1,10}(?:\.\d{1,6}0*)?$/.test(value)) return null
  const [whole,fraction='']=value.split('.')
  const amount=Number(whole)*1_000_000+Number(fraction.slice(0,6).padEnd(6,'0'))
  return Number.isSafeInteger(amount) ? amount : null
}

export function museMeter(db:DatabaseSync,quoteId:string) {
  return {
    start(slot:number,unsent=false) {
      db.prepare('INSERT INTO muse_costs(quote_id,slot,status,usd_micros) VALUES (?,?,?,?)')
        .run(quoteId,slot,unsent?'unsent':'pending',unsent?0:null)
    },
    record(slot:number,id:string,bill?:TaskBill) {
      const amount=usdMicros(bill?.cost_usd)
      const status=bill?.status==='refunded' && amount===0 ? 'refunded' :
        bill?.status==='settled' && amount!==null ? 'settled' : 'pending'
      // An omitted bill during polling must not erase a previous settlement.
      db.prepare(`UPDATE muse_costs SET task_id=?,status=?,usd_micros=?
        WHERE quote_id=? AND slot=? AND (task_id IS NULL OR task_id=?)
        AND (status='pending' OR (status='settled' AND ?='refunded'))`)
        .run(id,status,status==='pending'?null:amount,quoteId,slot,id,status)
    }
  }
}

export type MuseMeter=ReturnType<typeof museMeter>

// Only an explicit operator request may recheck a pending task. Never resubmit.
export async function checkPendingBills(db:DatabaseSync) {
  const key=process.env.TOAPIS_API_KEY?.trim()
  if(!key) return
  const rows=db.prepare(`SELECT quote_id,slot,task_id FROM muse_costs
    WHERE status='pending' AND task_id IS NOT NULL`).all()
  for(const row of rows) {
    const id=String(row.task_id)
    if(!/^[a-zA-Z0-9_-]+$/.test(id)) continue
    try {
      const response=await fetch('https://api.toapis.com/v1/images/generations/'+id,{
        method:'GET',headers:{Authorization:'Bearer '+key},redirect:'error',
        cache:'no-store',signal:AbortSignal.timeout(8_000)
      })
      if(!response.ok) continue
      const task=await response.json()
      if(task?.id===id) museMeter(db,String(row.quote_id)).record(Number(row.slot),id,task.billing)
    } catch { /* Leave unconfirmed bills pending. */ }
  }
}
