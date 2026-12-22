import type { DatabaseSync } from 'node:sqlite'

export type UsageEntry = {
  date: number
  model: string | null
  action: 'spent' | 'generated' | 'reserved' | 'failed' | 'granted'
  cents: number
  generations: number
}

// API jobs also belong to the studio gallery. Include each receipt only once.
// Only return display fields, never prompts, keys, or the underlying receipt.
export function accountUsage(db: DatabaseSync, owner: string, start: number, endExclusive: number) {
  return db.prepare(`
    WITH events AS (
      SELECT j.id AS tie, COALESCE(r.created_at, CAST(unixepoch(json_extract(j.receipt,'$.createdAt'),'subsec')*1000 AS INTEGER)) AS date,
        json_extract(j.receipt,'$.model') AS model,
        CASE WHEN json_extract(j.receipt,'$.chargedCents')>0 THEN 'spent' ELSE 'generated' END AS action,
        COALESCE(json_extract(j.receipt,'$.chargedCents'),0) AS cents,
        1 + COALESCE(json_array_length(j.receipt,'$.variations'),0) AS generations
      FROM render_owners o JOIN jobs j ON j.id=o.quote_id
      LEFT JOIN api_requests r ON r.quote_id=j.id AND r.owner=o.user_id
      WHERE o.user_id=?
      UNION ALL
      SELECT r.quote_id, r.created_at, json_extract(q.payload,'$.modelId'),
        CASE WHEN a.state='failed' THEN 'failed' ELSE 'reserved' END,
        CASE WHEN a.state='failed' THEN 0 ELSE r.cents END, 0
      FROM api_requests r JOIN nano_attempts a ON a.id=r.quote_id JOIN quotes q ON q.id=r.quote_id
      WHERE r.owner=? AND NOT EXISTS (SELECT 1 FROM jobs WHERE id=r.quote_id)
      UNION ALL
      SELECT reference, created_at, NULL, 'granted', cents, 0 FROM api_credit_grants WHERE owner=?
    )
    SELECT date, model, action, cents, generations FROM events
    WHERE date>=? AND date<? ORDER BY date DESC, tie
  `).all(owner,owner,owner,start,endExclusive) as UsageEntry[]
}
