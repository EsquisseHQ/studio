import type {DatabaseSync} from 'node:sqlite'
import type {Quote} from './types'
import {viaToAPIs,museCost} from './studio-image-models'
import {managedFee} from './usage-pricing'

export type WalletMode='local'|'test'|'live'
export const stancerSelected=()=>process.env.ESQUISSE_CHECKOUT_PROVIDER==='stancer'
export const isPilot=(id:string)=>id===(process.env.ESQUISSE_MUSE_PILOT_USER_ID?.trim()||process.env.ESQUISSE_NANO_PILOT_USER_ID?.trim())

export function walletMode():WalletMode|undefined {
  const mode=process.env.ESQUISSE_WALLET_MODE
  if(!viaToAPIs)return
  if(mode==='local' && !process.env.ESQUISSE_PUBLIC_ORIGIN && !process.env.BETTER_AUTH_URL)return mode
  if(stancerSelected())return mode==='test'&&process.env.STANCER_SECRET_KEY?.trim().startsWith('stest_')?mode:undefined
  if(process.env.ESQUISSE_CHECKOUT_PROVIDER && process.env.ESQUISSE_CHECKOUT_PROVIDER!=='stripe')return
  if(mode==='test' && process.env.STRIPE_SECRET_KEY?.startsWith('sk_test_'))return mode
  if(mode==='live' && process.env.STRIPE_SECRET_KEY?.startsWith('sk_live_') &&
    process.env.STRIPE_WEBHOOK_SECRET && process.env.TOAPIS_API_KEY?.trim() &&
    process.env.ESQUISSE_PUBLIC_ORIGIN?.startsWith('https://') &&
    process.env.ESQUISSE_PUBLIC_ORIGIN===process.env.BETTER_AUTH_URL &&
    process.env.RESEND_API_KEY && process.env.ESQUISSE_MAIL_FROM && process.env.ESQUISSE_DATA_DIR &&
    process.env.BETTER_AUTH_SECRET && budget()>0)return mode
}
export function walletFor(id:string|null){
  const mode=walletMode()
  if(id && (mode==='live'||!isPilot(id)))return mode
}
function budget(){
  const n=Number(process.env.ESQUISSE_MUSE_DAILY_CAP_CENTS)
  return Number.isSafeInteger(n)&&n>0?n*10000:0
}

const initialized=new WeakSet<DatabaseSync>()
export function initializeWallet(db:DatabaseSync){
  if(initialized.has(db))return
  db.exec(`CREATE TABLE IF NOT EXISTS studio_orders(
    id TEXT PRIMARY KEY,owner TEXT NOT NULL,mode TEXT NOT NULL CHECK(mode IN ('local','test','live')),
    cents INTEGER NOT NULL CHECK(cents BETWEEN 500 AND 10000),created INTEGER NOT NULL,
    session TEXT UNIQUE,intent TEXT UNIQUE,paid INTEGER,refunded INTEGER NOT NULL DEFAULT 0 CHECK(refunded BETWEEN 0 AND cents)
  ) STRICT;
  CREATE INDEX IF NOT EXISTS studio_order_owner ON studio_orders(owner,mode);
  CREATE TABLE IF NOT EXISTS studio_holds(
    id TEXT PRIMARY KEY REFERENCES quotes(id),owner TEXT NOT NULL,mode TEXT NOT NULL,
    created INTEGER NOT NULL,reserved INTEGER NOT NULL CHECK(reserved>0),
    captured INTEGER CHECK(captured BETWEEN 0 AND reserved),supplier_estimate INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX IF NOT EXISTS studio_hold_owner ON studio_holds(owner,mode);
  CREATE INDEX IF NOT EXISTS studio_hold_date ON studio_holds(mode,created);`)
  initialized.add(db)
}

export function unitMicros(resolution:string){
  const cost=museCost(resolution)
  return Math.round((cost+managedFee(cost))*10000)
}

export function walletSnapshot(db:DatabaseSync,owner:string,mode:WalletMode) {
  // Provider calls time out after ten minutes. A process crash must not lock
  // credit forever. A late save cannot capture a released hold.
  db.prepare('UPDATE studio_holds SET captured=0 WHERE owner=? AND mode=? AND captured IS NULL AND created<?')
    .run(owner,mode,Date.now()-15*60000)
  const row=db.prepare(`SELECT
    (SELECT coalesce(sum(cents-refunded),0)*10000 FROM studio_orders WHERE owner=? AND mode=? AND paid IS NOT NULL) AS funded,
    coalesce(sum(coalesce(captured,reserved)),0) AS used,
    coalesce(sum(reserved) FILTER (WHERE captured IS NULL),0) AS held
    FROM studio_holds WHERE owner=? AND mode=?`).get(owner,mode,owner,mode)!
  return {mode,available:Number(row.funded)-Number(row.used),held:Number(row.held),funded:Number(row.funded)}
}

export function walletHistory(db:DatabaseSync,owner:string,mode:WalletMode) {
  return db.prepare(`SELECT paid AS created,'deposit' AS kind,(cents-refunded)*10000 AS amount FROM studio_orders
    WHERE owner=? AND mode=? AND paid IS NOT NULL
    UNION ALL SELECT created,CASE WHEN captured IS NULL THEN 'hold' WHEN captured=0 THEN 'released' ELSE 'image' END,
      -coalesce(captured,reserved) FROM studio_holds WHERE owner=? AND mode=?
    ORDER BY created DESC LIMIT 20`).all(owner,mode,owner,mode)
}

// Called inside the same BEGIN IMMEDIATE transaction as the unique generation claim.
export function reserveMuse(db:DatabaseSync,owner:string,quote:Quote){
  const mode=quote.wallet!
  const amount=Math.round(quote.totalCents!*10000)
  const estimate=Math.round(quote.providerCents!*10000)
  if(amount<=0||amount!==unitMicros(quote.settings!.resolution)*quote.settings!.count)
    return 'Refresh the Muse price.'
  if(walletSnapshot(db,owner,mode).available<amount)return 'Insufficient Studio balance.'
  if(mode==='live'){
    const today=new Date().setUTCHours(0,0,0,0)
    const used=db.prepare("SELECT coalesce(sum(supplier_estimate),0) AS cost FROM studio_holds WHERE mode='live' AND created>=?").get(today)!
    if(Number(used.cost)+estimate>budget())return 'Daily Muse budget reached.'
  }
  db.prepare('INSERT INTO studio_holds(id,owner,mode,created,reserved,supplier_estimate) VALUES(?,?,?,?,?,?)')
    .run(quote.id,owner,mode,Date.now(),amount,estimate)
}

export function settleMuse(db:DatabaseSync,quote:Quote,delivered:number){
  if(!quote.wallet)return
  const charge=delivered*Math.round(quote.totalCents!*10000)/quote.settings!.count
  const result=db.prepare('UPDATE studio_holds SET captured=? WHERE id=? AND mode=? AND captured IS NULL')
    .run(charge,quote.id,quote.wallet)
  if(!result.changes)throw Error('Missing Studio reservation')
}
