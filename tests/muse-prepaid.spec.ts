import {test,expect} from '@playwright/test'
import {randomUUID} from 'node:crypto'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import sharp from 'sharp'
import {defaults} from '../lib/image-settings'
import {museModel,viaToAPIs} from '../lib/studio-image-models'
import {walletSnapshot} from '../lib/studio-wallet'

test('prepaid Muse captures once after a successful save, releases failures and respects the spending limit',async()=>{
  test.skip(!viaToAPIs)
  const original=global.fetch,env={...process.env}
  const owner=randomUUID()
  let calls=0
  const png=await sharp({create:{width:24,height:24,channels:3,background:'red'}}).png().toBuffer()
  const state=globalThis as typeof globalThis & {esquisseGatewayDb?:import('node:sqlite').DatabaseSync}
  const old=state.esquisseGatewayDb
  delete state.esquisseGatewayDb
  try {
    Object.assign(process.env,{ESQUISSE_DATA_DIR:mkdtempSync(path.join(tmpdir(),'wallet-live-fixture-')),
      ESQUISSE_WALLET_MODE:'live',STRIPE_SECRET_KEY:'sk_live_fixture',STRIPE_WEBHOOK_SECRET:'fake',
      TOAPIS_API_KEY:'fake',RESEND_API_KEY:'fake',ESQUISSE_MAIL_FROM:'test@example.test',
      ESQUISSE_PUBLIC_ORIGIN:'https://example.test',BETTER_AUTH_URL:'https://example.test',BETTER_AUTH_SECRET:'fake',
      ESQUISSE_MUSE_DAILY_CAP_CENTS:'1'})
    global.fetch=async(input,init)=>{
      if(String(input)==='https://files.toapis.com/out.png')return new Response(new Uint8Array(png))
      expect(String(input)).toBe('https://api.toapis.com/v1/images/generations')
      expect(init?.method).toBe('POST')
      calls++
      if(calls===2)return Response.json({}, {status:402})
      return Response.json({status:'completed',id:'fixture',billing:{status:'settled',cost_usd:'0.0048'},result:{data:[{url:'https://files.toapis.com/out.png'}]}})
    }
    const {db,quoteFor,generate}=await import('../lib/server')
    const make=()=>quoteFor('1:1',museModel.id,'png',[],defaults,owner)
    const quote=make()
    expect(quote.wallet).toBe('live')
    await expect(generate(quote.id,'Preview')).rejects.toMatchObject({status:402})
    expect(calls).toBe(0)
    db().prepare("INSERT INTO studio_orders(id,owner,mode,cents,created,paid) VALUES(?,?,'live',500,0,1)").run(randomUUID(),owner)
    expect(await generate(quote.id,'Preview')).toMatchObject({simulated:false,chargedCents:0.65})
    await generate(quote.id,'Preview')
    expect(calls).toBe(1)
    expect(await generate(make().id,'Rejected')).toMatchObject({state:'failed'})
    expect(walletSnapshot(db(),owner,'live')).toMatchObject({available:4993500,held:0})
    await expect(generate(make().id,'Budget exceeded')).rejects.toThrow('Daily Muse budget reached.')
    expect(calls).toBe(2)
  }finally{
    global.fetch=original
    process.env=env
    const db=(globalThis as typeof state).esquisseGatewayDb
    db?.close()
    state.esquisseGatewayDb=old
  }
})
