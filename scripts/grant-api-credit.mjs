import { DatabaseSync } from 'node:sqlite'
import path from 'node:path'

const [owner, amount, reference] = process.argv.slice(2)
const cents = Number(amount)
if (!owner || !/^\d+$/.test(amount ?? '') || !Number.isSafeInteger(cents) || cents < 1 || cents > 1_000_000 ||
    !reference || reference.length > 128) throw Error('Usage: node scripts/grant-api-credit.mjs ACCOUNT_ID USD_CENTS UNIQUE_REFERENCE')
const dir = process.env.ESQUISSE_DATA_DIR || '.esquisse'
const accounts = new DatabaseSync(path.join(dir,'accounts.sqlite'), {readOnly:true})
if (!accounts.prepare('SELECT 1 FROM user WHERE id=?').get(owner)) throw Error('Unknown account ID.')
accounts.close()
const db = new DatabaseSync(path.join(dir,'studio.sqlite'))
db.exec('PRAGMA busy_timeout=5000')
const result = db.prepare('INSERT OR IGNORE INTO api_credit_grants(reference,owner,cents) VALUES (?,?,?)').run(reference,owner,cents)
const grant = db.prepare('SELECT owner,cents FROM api_credit_grants WHERE reference=?').get(reference)
if (grant.owner !== owner || grant.cents !== cents) throw Error('That reference already identifies a different grant.')
console.log(result.changes ? 'API credit granted.' : 'This grant was already recorded.')
db.close()
