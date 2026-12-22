import { z } from 'zod'
import { accountId } from '../../../../lib/auth'
import { apiBalance } from '../../../../lib/api-store'
import { json, apiError } from '../../../../lib/api-http'
import { db } from '../../../../lib/server'
import { accountUsage } from '../../../../lib/account-usage'

export const runtime = 'nodejs'

export async function GET(request: Request) {
  try {
    const owner = await accountId(request)
    if (!owner) return json({error:'Sign in to see API usage.'},401)
    const params = new URL(request.url).searchParams
    const start = z.iso.date().parse(params.get('start'))
    const end = z.iso.date().parse(params.get('end'))
    if (end < start || end > new Date().toISOString().slice(0,10)) return json({error:'Choose a past or current date range.'},400)
    const connection = db()
    if (params.get('part') === 'history') {
      const entries = accountUsage(connection, owner, Date.parse(start), Date.parse(end) + 86400000)
      return json({entries, balance:apiBalance(connection,owner)})
    }
    const rows = connection.prepare(`SELECT strftime('%Y-%m-%dT%H', r.created_at / 1000, 'unixepoch') AS hour,
      json_extract(q.payload,'$.modelId') AS model, COUNT(*) AS requests,
      COUNT(CASE WHEN json_extract(j.receipt,'$.chargedCents')>0 THEN 1 END) AS billed,
      SUM(COALESCE(json_extract(j.receipt,'$.chargedCents'),0)) AS cents
      FROM api_requests r JOIN quotes q ON q.id=r.quote_id LEFT JOIN jobs j ON j.id=r.quote_id
      WHERE r.owner=? AND r.created_at>=? AND r.created_at<? GROUP BY hour,model ORDER BY hour,model`)
      .all(owner,Date.parse(start),Date.parse(end)+86400000)
    return json({rows, balance:apiBalance(connection,owner)})
  } catch (error) { return apiError(error) }
}
