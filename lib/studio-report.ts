import {createHash} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import path from 'node:path'

export function countAccounts() {
  const file=path.resolve(process.env.ESQUISSE_DATA_DIR || '.esquisse','accounts.sqlite')
  const accounts=new DatabaseSync(file,{readOnly:true})
  try {return Number(accounts.prepare('SELECT count(*) AS n FROM user').get()!.n)}
  finally {accounts.close()}
}

export function studioReport(db:DatabaseSync) {
  const library=db.prepare(`
    WITH files AS (
      SELECT id AS batch,length(image) AS bytes FROM jobs
      UNION ALL SELECT quote_id,length(image) FROM variations
    )
    SELECT count(*) AS images, count(o.user_id) AS owned, count(DISTINCT o.user_id) AS creators,
      coalesce(sum(bytes),0) AS bytes FROM files LEFT JOIN render_owners o ON o.quote_id=batch
  `).get() as {images:number;owned:number;creators:number;bytes:number}

  // One receipt/debit per batch, one supplier charge per slot. Never sum
  // variation receipts, which also contain the full price of the batch.
  const batches=db.prepare(`
    WITH bills AS (
      SELECT quote_id, count(usd_micros) AS confirmed, sum(usd_micros) AS cost,
        count(*) FILTER(WHERE status='pending' AND task_id IS NOT NULL) AS checkable,
        count(*) FILTER(WHERE status='refunded') AS refunded
      FROM muse_costs GROUP BY quote_id
    )
    SELECT a.started, o.user_id AS owner, json_extract(q.payload,'$.settings.resolution') AS resolution,
      json_extract(q.payload,'$.settings.count') AS requested,
      CASE WHEN j.id IS NULL THEN 0 ELSE 1+coalesce(json_array_length(j.receipt,'$.variations'),0) END AS delivered,
      round(json_extract(q.payload,'$.providerCents')*10000) AS estimate,
      round(coalesce(json_extract(j.receipt,'$.chargedCents'),0)*10000) AS debit,
      coalesce(b.cost,0) AS cost, coalesce(b.confirmed,0) AS confirmed,
      coalesce(b.checkable,0) AS checkable, coalesce(b.refunded,0) AS refunded
    FROM nano_attempts a JOIN quotes q ON q.id=a.id
      LEFT JOIN render_owners o ON o.quote_id=a.id LEFT JOIN jobs j ON j.id=a.id
      LEFT JOIN bills b ON b.quote_id=a.id
    WHERE json_extract(q.payload,'$.modelId')='muse-image-2.0'
      AND coalesce(json_extract(q.payload,'$.wallet'),'live')='live'
      AND json_extract(q.payload,'$.supplier')='ToAPIs' AND json_extract(q.payload,'$.currency')='USD'
      AND coalesce(json_extract(j.receipt,'$.simulated'),0)=0
    ORDER BY a.started DESC
  `).all() as {started:number;owner:string|null;resolution:string;requested:number;delivered:number;
    estimate:number;debit:number;cost:number;confirmed:number;checkable:number;refunded:number}[]
  const totals={requested:0,delivered:0,pending:0,checkable:0,refunded:0,cost:0,debit:0,estimate:0}
  const recent=batches.map(({owner,...row})=>{
    const pending=row.requested-row.confirmed
    totals.pending+=pending
    for(const key of ['requested','delivered','checkable','refunded','cost','debit','estimate'] as const) totals[key]+=row[key]
    return {...row,pending,account:owner ? createHash('sha256').update(owner).digest('hex').slice(0,8) : null}
  }).slice(0,25)
  const margin=totals.pending ? null : totals.debit-totals.cost
  return {library,totals,margin,recent}
}
