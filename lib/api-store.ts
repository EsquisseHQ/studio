import type { DatabaseSync } from 'node:sqlite'
import { createHash, randomBytes, randomUUID } from 'node:crypto'

const initialized = new WeakSet<DatabaseSync>()
export function initializeApi(db: DatabaseSync) {
  if (initialized.has(db)) return
  db.exec(`CREATE TABLE IF NOT EXISTS api_keys (
    id TEXT PRIMARY KEY, owner TEXT NOT NULL, label TEXT NOT NULL, prefix TEXT NOT NULL,
    digest TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL, expires_on TEXT, expires_at TEXT);
    CREATE INDEX IF NOT EXISTS api_key_owner ON api_keys(owner);
    CREATE TABLE IF NOT EXISTS api_providers (
      owner TEXT NOT NULL, provider TEXT NOT NULL, sealed TEXT NOT NULL,
      balance REAL, allowance INTEGER NOT NULL, checked TEXT NOT NULL, stale INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY(owner,provider));
    CREATE TABLE IF NOT EXISTS api_route_preferences (
      owner TEXT NOT NULL, scope TEXT NOT NULL, provider TEXT NOT NULL, PRIMARY KEY(owner,scope));
    CREATE TRIGGER IF NOT EXISTS delete_key_preference AFTER DELETE ON api_keys BEGIN
      DELETE FROM api_route_preferences WHERE owner=OLD.owner AND scope=OLD.id;
    END;
    CREATE TRIGGER IF NOT EXISTS delete_provider_preferences AFTER DELETE ON api_providers BEGIN
      DELETE FROM api_route_preferences WHERE owner=OLD.owner AND provider=OLD.provider;
    END;
    CREATE TABLE IF NOT EXISTS api_credit_grants (
      reference TEXT PRIMARY KEY, owner TEXT NOT NULL, cents INTEGER NOT NULL CHECK(cents > 0));
    CREATE INDEX IF NOT EXISTS api_credit_owner ON api_credit_grants(owner);
    CREATE TABLE IF NOT EXISTS api_billing_profiles (
      owner TEXT PRIMARY KEY, address TEXT NOT NULL DEFAULT '{}', demo_card INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS api_requests (
      owner TEXT NOT NULL, nonce TEXT NOT NULL, fingerprint TEXT NOT NULL, quote_id TEXT NOT NULL UNIQUE REFERENCES quotes(id),
      cents INTEGER NOT NULL CHECK(cents >= 0), created_at INTEGER NOT NULL, PRIMARY KEY(owner,nonce));
    CREATE INDEX IF NOT EXISTS api_requests_day ON api_requests(owner,created_at)`)
  db.exec('BEGIN IMMEDIATE')
  try {
    if (!db.prepare('PRAGMA table_info(api_credit_grants)').all().some(column=>column.name==='created_at'))
      db.exec('ALTER TABLE api_credit_grants ADD COLUMN created_at INTEGER')
    if (!db.prepare('PRAGMA table_info(api_credit_grants)').all().some(column=>column.name==='balance_after'))
      db.exec('ALTER TABLE api_credit_grants ADD COLUMN balance_after INTEGER')
    // Freeze the reference at insertion, including the remaining balance and active reservations.
    db.exec(`CREATE TRIGGER IF NOT EXISTS api_grant_balance AFTER INSERT ON api_credit_grants BEGIN
      UPDATE api_credit_grants SET balance_after=${availableSql('NEW.owner')} WHERE reference=NEW.reference;
    END`)
    db.exec(`CREATE TRIGGER IF NOT EXISTS api_grant_date AFTER INSERT ON api_credit_grants
      WHEN NEW.created_at IS NULL BEGIN
        UPDATE api_credit_grants SET created_at=CAST(unixepoch('subsec')*1000 AS INTEGER) WHERE reference=NEW.reference;
      END`)
    const columns=db.prepare('PRAGMA table_info(api_keys)').all()
    if (!columns.some(column=>column.name==='expires_on'))
      db.exec('ALTER TABLE api_keys ADD COLUMN expires_on TEXT')
    if (!columns.some(column=>column.name==='expires_at'))
      db.exec('ALTER TABLE api_keys ADD COLUMN expires_at TEXT')
    db.exec('COMMIT')
  } catch (error) { db.exec('ROLLBACK'); throw error }
  initialized.add(db)
}
export const digest = (data: string | Buffer) => createHash('sha256').update(data).digest('hex')
export const activeKey = "(expires_on IS NULL OR expires_on >= date('now')) AND (expires_at IS NULL OR expires_at > strftime('%Y-%m-%dT%H:%M:%fZ','now'))"
export function keyOwner(db: DatabaseSync, request: Request) {
  const match = /^Bearer (esq_[a-f0-9]{64})$/i.exec(request.headers.get('authorization') ?? '')
  if (!match) return null
  return db.prepare(`SELECT owner FROM api_keys WHERE digest=? AND ${activeKey}`).get(digest(match[1]))?.owner as string | undefined
}
export function createKey(db: DatabaseSync, owner: string, label: string, expiresOn:string|null=null, expiresAt:string|null=null) {
  const secret = 'esq_' + randomBytes(32).toString('hex')
  const result = db.prepare(`INSERT INTO api_keys (id,owner,label,prefix,digest,created_at,expires_on,expires_at) SELECT ?,?,?,?,?,?,?,? WHERE
    (SELECT COUNT(*) FROM api_keys WHERE owner=? AND ${activeKey}) < 10`).run(randomUUID(), owner, label, secret.slice(0,12),
      digest(secret), new Date().toISOString(), expiresOn, expiresAt, owner)
  return result.changes ? secret : null
}
export function apiBalance(db: DatabaseSync, owner: string) {
  // A submitted request reserves its price. A definitive failure releases it.
  // A completed or unconfirmed submission continues to count exactly once.
  return Number(db.prepare(`SELECT ${availableSql(':owner')} AS available`).get({owner})!.available)
}

function availableSql(owner:':owner'|'NEW.owner') {
  return `(SELECT COALESCE(SUM(cents),0) FROM api_credit_grants WHERE owner=${owner}) -
    (SELECT COALESCE(SUM(r.cents),0) FROM api_requests r JOIN nano_attempts a ON r.quote_id=a.id
      WHERE r.owner=${owner} AND a.state!='failed')`
}

export function balanceProgress(db:DatabaseSync,owner:string) {
  // For grants predating snapshots, reconstruct the last refill from the dated ledger.
  const row=db.prepare(`SELECT ${availableSql(':owner')} AS balance, g.balance_after, g.created_at,
    CASE WHEN g.balance_after IS NULL THEN (
      SELECT COALESCE(SUM(r.cents),0) FROM api_requests r JOIN nano_attempts a ON a.id=r.quote_id
      WHERE r.owner=:owner AND a.state!='failed' AND r.created_at>=COALESCE(g.created_at,0)
    ) END AS since_grant
    FROM api_credit_grants g WHERE g.owner=:owner ORDER BY g.rowid DESC LIMIT 1`).get({owner})
  if(!row)return {balance:0,reference:0}
  const balance=Number(row.balance)
  return {balance,reference:row.balance_after==null?balance+Number(row.since_grant):Number(row.balance_after)}
}
export function listKeys(db: DatabaseSync, owner: string) {
  return db.prepare('SELECT id,label,prefix,created_at,expires_on,expires_at FROM api_keys WHERE owner=? ORDER BY created_at DESC').all(owner)
}
export function apiMarkupCents() {
  const value = Number(process.env.ESQUISSE_API_MARKUP_CENTS || 0)
  if (!Number.isSafeInteger(value) || value < 0 || value > 10000) throw new Error('Invalid API markup configuration.')
  return value
}
