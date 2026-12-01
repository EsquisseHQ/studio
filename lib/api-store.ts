import type { DatabaseSync } from 'node:sqlite'
import { createHash, randomBytes, randomUUID } from 'node:crypto'

export function initializeApi(db: DatabaseSync) {
  db.exec(`CREATE TABLE IF NOT EXISTS api_keys (
    id TEXT PRIMARY KEY, owner TEXT NOT NULL, label TEXT NOT NULL, prefix TEXT NOT NULL,
    digest TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS api_key_owner ON api_keys(owner);
    CREATE TABLE IF NOT EXISTS api_credit_grants (
      reference TEXT PRIMARY KEY, owner TEXT NOT NULL, cents INTEGER NOT NULL CHECK(cents > 0));
    CREATE INDEX IF NOT EXISTS api_credit_owner ON api_credit_grants(owner);
    CREATE TABLE IF NOT EXISTS api_requests (
      owner TEXT NOT NULL, nonce TEXT NOT NULL, fingerprint TEXT NOT NULL, quote_id TEXT NOT NULL UNIQUE REFERENCES quotes(id),
      cents INTEGER NOT NULL CHECK(cents >= 0), created_at INTEGER NOT NULL, PRIMARY KEY(owner,nonce));
    CREATE INDEX IF NOT EXISTS api_requests_day ON api_requests(owner,created_at)`)
}
export const digest = (data: string | Buffer) => createHash('sha256').update(data).digest('hex')
export function keyOwner(db: DatabaseSync, request: Request) {
  const match = /^Bearer (esq_[a-f0-9]{64})$/i.exec(request.headers.get('authorization') ?? '')
  if (!match) return null
  return db.prepare('SELECT owner FROM api_keys WHERE digest=?').get(digest(match[1]))?.owner as string | undefined
}
export function createKey(db: DatabaseSync, owner: string, label: string) {
  const secret = 'esq_' + randomBytes(32).toString('hex')
  const result = db.prepare(`INSERT INTO api_keys SELECT ?,?,?,?,?,? WHERE
    (SELECT COUNT(*) FROM api_keys WHERE owner=?) < 10`).run(randomUUID(), owner, label, secret.slice(0,12),
      digest(secret), new Date().toISOString(), owner)
  return result.changes ? secret : null
}
export function apiBalance(db: DatabaseSync, owner: string) {
  // A submitted request reserves its price. A definitive failure releases it.
  // A completed or unconfirmed submission continues to count exactly once.
  const row = db.prepare(`SELECT
    (SELECT COALESCE(SUM(cents),0) FROM api_credit_grants WHERE owner=?) -
    (SELECT COALESCE(SUM(r.cents),0) FROM api_requests r JOIN nano_attempts a ON r.quote_id=a.id
      WHERE r.owner=? AND a.state!='failed') AS available`).get(owner, owner)!
  return Number(row.available)
}
export function listKeys(db: DatabaseSync, owner: string) {
  return db.prepare('SELECT id,label,prefix,created_at FROM api_keys WHERE owner=? ORDER BY created_at DESC').all(owner)
}
export function apiMarkupCents() {
  const value = Number(process.env.ESQUISSE_API_MARKUP_CENTS || 0)
  if (!Number.isSafeInteger(value) || value < 0 || value > 10000) throw new Error('Invalid API markup configuration.')
  return value
}
