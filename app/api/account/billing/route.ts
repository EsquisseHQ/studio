import { z } from 'zod'
import { requireAccount } from '../../../../lib/account-request'
import { apiBalance, balanceProgress } from '../../../../lib/api-store'
import { apiError, json, readJson } from '../../../../lib/api-http'
import { db } from '../../../../lib/server'
import {walletFor,walletSnapshot} from '../../../../lib/studio-wallet'

export const runtime='nodejs'
const field=z.string().trim().max(200)
const address=z.object({name:field,email:z.union([z.literal(''),z.email().max(254)]),contact:field,
  line1:field,line2:field,city:field,state:field,postal:field,country:field,taxType:field,taxId:field}).strict()
const changes=z.union([z.object({address}).strict(),z.object({demoCard:z.boolean()}).strict()])

export async function GET(request:Request) {
  try {
    const owner=await requireAccount(request)
    const sql=db()
    const query=new URL(request.url).searchParams
    if (query.get('part')==='balance')return json(balanceProgress(sql,owner))
    if (query.get('part')==='menu') {
      const mode=walletFor(owner)
      if(!mode)return json(balanceProgress(sql,owner))
      const {available,funded}=walletSnapshot(sql,owner,mode)
      const api=balanceProgress(sql,owner)
      if(api.reference && !funded)return json({...api,hasStudio:true})
      return json({balance:available/10000,reference:funded/10000,studio:mode})
    }
    if (query.get('part')==='total-spent') {
      const total=sql.prepare(`SELECT COALESCE(SUM(json_extract(j.receipt,'$.chargedCents')),0) AS cents
        FROM api_requests r JOIN jobs j ON j.id=r.quote_id WHERE r.owner=?`).get(owner)
      return json({cents:total?.cents})
    }
    if (query.get('part')==='history') {
      const start=z.iso.date().nullable().parse(query.get('start'))
      const end=z.iso.date().nullable().parse(query.get('end'))
      if (start && end && start>end) return json({error:'Invalid date range.'},400)
      const type=z.enum(['credit','usage']).nullable().parse(query.get('type'))
      const status=z.enum(['Completed','Reserved','Failed']).nullable().parse(query.get('status'))
      const page=z.coerce.number().int().min(0).max(1000000).parse(query.get('page') ?? 0)
      const entries=sql.prepare(`WITH ledger AS (
        SELECT 'credit' AS type, created_at AS date, cents AS amount, 'Completed' AS status, reference AS tie
        FROM api_credit_grants WHERE owner=?
        UNION ALL
        SELECT 'usage', r.created_at,
          CASE WHEN j.id IS NOT NULL THEN -json_extract(j.receipt,'$.chargedCents')
               WHEN a.state='failed' THEN 0 ELSE -r.cents END,
          CASE WHEN j.id IS NOT NULL THEN 'Completed' WHEN a.state='failed' THEN 'Failed' ELSE 'Reserved' END, r.quote_id
        FROM api_requests r LEFT JOIN jobs j ON j.id=r.quote_id LEFT JOIN nano_attempts a ON a.id=r.quote_id
        WHERE r.owner=? AND (a.id IS NOT NULL OR j.id IS NOT NULL)
      ) SELECT type,date,amount,status FROM ledger WHERE (? IS NULL OR date>=?) AND (? IS NULL OR date<?)
        AND (? IS NULL OR type=?) AND (? IS NULL OR status=?) ORDER BY date DESC,tie LIMIT 21 OFFSET ?`)
        .all(owner,owner,start,start?Date.parse(start):null,end,end?Date.parse(end)+86400000:null,type,type,status,status,page*20)
      return json({entries:entries.slice(0,20),more:entries.length>20})
    }
    const profile=sql.prepare('SELECT address,demo_card FROM api_billing_profiles WHERE owner=?').get(owner)
    const monthStart=new Date()
    monthStart.setUTCDate(1);monthStart.setUTCHours(0,0,0,0)
    const spend=sql.prepare(`SELECT COALESCE(SUM(json_extract(j.receipt,'$.chargedCents')),0) AS cents
      FROM api_requests r JOIN jobs j ON j.id=r.quote_id WHERE r.owner=? AND r.created_at>=?`).get(owner,monthStart.getTime())
    return json({balance:apiBalance(sql,owner),monthlySpend:spend?.cents,address:JSON.parse(String(profile?.address ?? '{}')),demoCard:!!profile?.demo_card})
  } catch (error) {return apiError(error)}
}

export async function PUT(request:Request) {
  try {
    const owner=await requireAccount(request)
    const change=changes.parse(await readJson(request,12000))
    if ('address' in change) db().prepare(`INSERT INTO api_billing_profiles(owner,address) VALUES(?,?)
      ON CONFLICT(owner) DO UPDATE SET address=excluded.address`).run(owner,JSON.stringify(change.address))
    else db().prepare(`INSERT INTO api_billing_profiles(owner,demo_card) VALUES(?,?)
      ON CONFLICT(owner) DO UPDATE SET demo_card=excluded.demo_card`).run(owner,Number(change.demoCard))
    return json({saved:true})
  } catch (error) {return apiError(error)}
}
