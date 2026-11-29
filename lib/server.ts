import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { createHash, randomUUID } from 'node:crypto'
import sharp from 'sharp'
import { displayReceipt, fluxRate, type AttemptStatus, type FileFormat, type Format, type Quote, type Receipt, type ReferenceInfo } from './types'
import { fluxProviderCents, trialFeeCents } from './catalog'
import { pollFlux, submitFlux } from './bfl'
import { formatSize } from './image-formats'
import { compatibleSettings, defaults, outputSize, type ImageSettings } from './image-settings'
import { demoSource, renderDemo } from './demo-render'

const local = globalThis as typeof globalThis & { esquisseDb?: DatabaseSync }
function db() {
  if (local.esquisseDb) return local.esquisseDb
  const dir = path.resolve(process.env.ESQUISSE_DATA_DIR || '.esquisse')
  mkdirSync(dir, { recursive: true })
  const connection = new DatabaseSync(path.join(dir, 'studio.sqlite'))
  connection.exec(`PRAGMA busy_timeout=5000;
    PRAGMA journal_mode=WAL;
    PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS quotes (id TEXT PRIMARY KEY, payload TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS render_owners (quote_id TEXT PRIMARY KEY REFERENCES quotes(id), user_id TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS renders_by_owner ON render_owners(user_id);
    CREATE TABLE IF NOT EXISTS jobs (id TEXT PRIMARY KEY REFERENCES quotes(id), receipt TEXT NOT NULL, image BLOB NOT NULL);
    CREATE TABLE IF NOT EXISTS variations (id TEXT PRIMARY KEY, quote_id TEXT NOT NULL REFERENCES quotes(id), receipt TEXT NOT NULL, image BLOB NOT NULL);
    CREATE TABLE IF NOT EXISTS flux_attempts (
      id TEXT PRIMARY KEY REFERENCES quotes(id), prompt TEXT NOT NULL, started INTEGER NOT NULL,
      state TEXT NOT NULL, request_id TEXT, polling_url TEXT, message TEXT);`)
  local.esquisseDb = connection
  return connection
}
export class StudioError extends Error {
  constructor(readonly status: number, message: string) { super(message) }
}
export function quoteFor(format: Format, model: 'demo' | 'flux' = 'demo', fileFormat: FileFormat = 'png', references?: ReferenceInfo[], settings: ImageSettings = defaults, userId: string | null = null): Quote {
  const live = model === 'flux'
  const size = formatSize(model, format)
  if (!size) throw new StudioError(400, 'This model does not support the selected aspect ratio.')
  const demoCents = size !== 'reference' && size[0] * size[1] > 1024 * 1024 ? 5 : 4
  const allowed = compatibleSettings(model, fileFormat, settings)
  if (Object.entries(allowed).some(([key, value]) => settings[key as keyof ImageSettings] !== value))
    throw new StudioError(400, 'These image settings are unavailable for this model or file format.')
  const providerCents = (live ? fluxProviderCents : demoCents) * settings.count
  const studioCents = trialFeeCents * settings.count
  const quote: Quote = { id: randomUUID(), format, rate: live ? fluxRate : 'demo-v1', currency: live ? 'USD' : 'EUR', providerCents,
    settings, studioCents, fileFormat, ...(references?.length ? {references} : {}), taxCents: 0, totalCents: providerCents + studioCents, expiresAt: new Date(Date.now() + 900_000).toISOString() }
  const connection = db()
  connection.exec('BEGIN IMMEDIATE')
  try {
    connection.prepare('INSERT INTO quotes VALUES (?, ?)').run(quote.id, JSON.stringify(quote))
    if (userId) connection.prepare('INSERT INTO render_owners VALUES (?, ?)').run(quote.id, userId)
    connection.exec('COMMIT')
  } catch (error) { connection.exec('ROLLBACK'); throw error }
  return quote
}
export function canAccessRender(id: string, userId: string | null) {
  const row = db().prepare('SELECT user_id FROM render_owners WHERE quote_id = COALESCE((SELECT quote_id FROM variations WHERE id=?),?)').get(id,id)
  return row ? row.user_id === userId : userId === null
}
export function accountGallery(userId: string) {
  const rows = db().prepare('SELECT j.receipt FROM render_owners o JOIN jobs j ON j.id=o.quote_id WHERE o.user_id=? ORDER BY j.rowid DESC').all(userId)
  return rows.flatMap(row => {
    const receipt = displayReceipt(JSON.parse(String(row.receipt)))
    return [receipt, ...(receipt.variations ?? [])]
  })
}
export function receiptFor(id: string): Receipt | undefined {
  const row = db().prepare('SELECT receipt FROM jobs WHERE id = ? UNION ALL SELECT receipt FROM variations WHERE id = ?').get(id,id)
  return row && displayReceipt(JSON.parse(String(row.receipt)))
}
export function imageFor(id: string) {
  return db().prepare('SELECT image FROM jobs WHERE id = ? UNION ALL SELECT image FROM variations WHERE id = ?').get(id,id)?.image as Uint8Array | undefined
}
function replay(receipt: Receipt, prompt: string) {
  if (receipt.prompt !== prompt) throw new StudioError(409, 'This quote was already used for a different prompt.')
  return receipt
}
function attemptFor(id: string) {
  return db().prepare('SELECT * FROM flux_attempts WHERE id = ?').get(id)
}
const pending = (id: string, message = 'Black Forest Labs is generating the image.'): AttemptStatus => ({ id, state: 'pending', message })
const uncertain = 'Check your BFL account to see whether the request was received. This attempt will not be submitted again.'

export async function statusFor(id: string): Promise<Receipt | AttemptStatus> {
  const receipt = receiptFor(id)
  if (receipt) return receipt
  const attempt = attemptFor(id)
  if (!attempt) throw new StudioError(404, 'Attempt not found.')
  if (attempt.state === 'failed') return { id, state: 'failed', message: String(attempt.message)
    .replace('BFL a refusé la demande (HTTP ', 'BFL rejected the request (HTTP ')
    .replace('Vérifie la clé et les crédits.', 'Check your API key and credit balance.')
    .replace('BFL a terminé cet essai sans livrer d’image (', 'BFL finished the attempt without delivering an image (') }
  if (attempt.state === 'review' || (attempt.state === 'submitting' && Date.now() - Number(attempt.started) > 30_000))
    return { id, state: 'review', message: uncertain }
  if (attempt.state === 'submitting') return pending(id, 'Submitting to Black Forest Labs…')
  const key = !process.env.ESQUISSE_PUBLIC_ORIGIN && process.env.BFL_API_KEY
  if (!key) throw new StudioError(503, 'Set your BFL key to resume this attempt.')
  const quote: Quote = JSON.parse(String(db().prepare('SELECT payload FROM quotes WHERE id = ?').get(id)!.payload))
  try {
    const result = await pollFlux(String(attempt.polling_url), key)
    if (result.bytes) {
      const { data, info } = await sharp(result.bytes, { limitInputPixels: 4096 * 4096 }).toFormat(quote.fileFormat ?? 'png').toBuffer({ resolveWithObject: true })
      const completed: Receipt = { id, quote, prompt: String(attempt.prompt), model: 'FLUX 1.1 [pro]', simulated: false,
        providerRequestId: String(attempt.request_id), chargedCents: 0, createdAt: new Date().toISOString(), width: info.width, height: info.height,
        billing: { providerPayer: 'BFL account holder', providerQuotedCents: quote.providerCents, studioCollectedCents: 0 } }
      db().prepare('INSERT OR IGNORE INTO jobs VALUES (?, ?, ?)').run(id, JSON.stringify(completed), data)
      return receiptFor(id)!
    }
    if (['Error', 'Failed', 'Request Moderated', 'Content Moderated', 'Task not found'].includes(result.status)) {
      const message = 'BFL finished the attempt without delivering an image (' + result.status + ').'
      db().prepare("UPDATE flux_attempts SET state='failed', message=? WHERE id=?").run(message, id)
      return { id, state: 'failed', message }
    }
    return pending(id)
  } catch { return pending(id, 'The result is temporarily unavailable. Checking the same attempt again…') }
}

async function referenceImage(images: Buffer[], live: boolean) {
  if (!images.length) return
  try {
    for (const image of images) {
      const meta = await sharp(image, { limitInputPixels: 1024 * 1024 }).metadata()
      if (!['jpeg','webp','png'].includes(meta.format) || (meta.pages ?? 1) > 1 || meta.width > 1024 || meta.height > 1024) throw new Error()
    }
    if (images.length === 1) return live ? sharp(images[0]).flatten({background:'#fff'}).jpeg().toBuffer() : images[0]
    const rows = Math.ceil(images.length / 2)
    const tiles = await Promise.all(images.map(async (image, i) => ({
      input: await sharp(image).resize(512, 512, {fit:'contain', background:live ? '#222' : '#00000000'}).png().toBuffer(),
      top: Math.floor(i / 2) * 512, left: (i % 2) * 512
    })))
    const board = sharp({create:{width:1024, height:rows * 512, channels:4, background:live ? '#222' : '#00000000'}}).composite(tiles)
    return live ? await board.jpeg().toBuffer() : await board.png().toBuffer()
  } catch { throw new StudioError(400, 'Choose a valid reference image.') }
}

export async function generate(id: string, prompt: string, images: string[] = []) {
  const row = db().prepare('SELECT payload FROM quotes WHERE id = ?').get(id)
  if (!row) throw new StudioError(404, 'Quote not found.')
  const quote: Quote = JSON.parse(String(row.payload))
  const refs = quote.references ?? []
  const buffers = images.map(image => Buffer.from(image, 'base64'))
  if (refs.length !== buffers.length || buffers.some((b, i) => createHash('sha256').update(b).digest('hex') !== refs[i].digest))
    throw new StudioError(409, 'The references changed. Refresh the quote before generating.')
  const previous = receiptFor(id)
  if (previous) return replay(previous, prompt)
  const existing = attemptFor(id)
  if (existing) {
    if (existing.prompt !== prompt) throw new StudioError(409, 'This quote has already been used.')
    return statusFor(id)
  }
  if (Date.parse(quote.expiresAt) <= Date.now()) throw new StudioError(410, 'This quote has expired. Refresh it to get a new price.')
  const reference = await referenceImage(buffers, quote.rate === fluxRate)
  if (quote.rate === fluxRate) {
    const size = formatSize('flux', quote.format)
    if (!size || size === 'reference') throw new StudioError(400, 'Unsupported FLUX aspect ratio.')
    const key = !process.env.ESQUISSE_PUBLIC_ORIGIN && process.env.BFL_API_KEY
    if (!key) throw new StudioError(503, 'Set BFL_API_KEY in .env.local and restart the studio.')
    const claim = db().prepare("INSERT OR IGNORE INTO flux_attempts (id,prompt,started,state) VALUES (?,?,?,'submitting')")
      .run(id, prompt, Date.now())
    if (!claim.changes) {
      if (attemptFor(id)?.prompt !== prompt) throw new StudioError(409, 'This quote has already been used.')
      return statusFor(id)
    }
    try {
      const labels = refs.map((ref, i) => `${i + 1}. ${ref.kind}: ${ref.name}`).join('\n')
      const providerPrompt = labels ? prompt + '\nVisual references in reading order:\n' + labels : prompt
      const ack = await submitFlux(providerPrompt, key, size, reference)
      if (ack.rejected) {
        const message = 'BFL rejected the request (HTTP ' + ack.rejected + '). Check your API key and credit balance.'
        db().prepare("UPDATE flux_attempts SET state='failed', message=? WHERE id=?").run(message, id)
        return { id, state: 'failed' as const, message }
      }
      db().prepare("UPDATE flux_attempts SET state='polling',request_id=?,polling_url=? WHERE id=?")
        .run(ack.requestId!, ack.pollingUrl!, id)
    } catch {
      db().prepare("UPDATE flux_attempts SET state='review' WHERE id=?").run(id)
      return { id, state: 'review' as const, message: uncertain }
    }
    return pending(id)
  }
  const size = formatSize('demo', quote.format)
  if (!size) throw new StudioError(400, 'Unsupported demo aspect ratio.')
  let baseSize: readonly [number, number] = size === 'reference' ? [1024,1024] : size
  if (size === 'reference' && buffers.length) {
    const first = await sharp(buffers[0]).metadata()
    baseSize = [first.width, first.height]
  }
  const settings = quote.settings ?? defaults
  const [width, height] = outputSize(baseSize, settings.resolution)
  const source = await demoSource(reference, settings.background === 'Transparent')
  const receipt: Receipt = { id, quote, prompt, model: 'Esquisse Demo', simulated: true, chargedCents: 0,
    createdAt: new Date().toISOString(), width, height }
  const results: {receipt: Receipt; bytes: Buffer}[] = []
  for (let i = 0; i < settings.count; i++) {
    const bytes = await renderDemo(source, width, height, settings, quote.fileFormat ?? 'png', prompt, i, Boolean(reference))
    results.push({receipt:i ? {...receipt, id:randomUUID()} : receipt, bytes})
  }
  const variants = results.slice(1)
  if (variants.length) receipt.variations = variants.map(item => item.receipt)
  const connection = db()
  connection.exec('BEGIN IMMEDIATE')
  try {
    const inserted = connection.prepare('INSERT OR IGNORE INTO jobs VALUES (?, ?, ?)').run(id, JSON.stringify(receipt), results[0].bytes)
    if (inserted.changes && variants.length) {
      const save = connection.prepare('INSERT INTO variations VALUES (?, ?, ?, ?)')
      for (const item of variants) save.run(item.receipt.id, id, JSON.stringify(item.receipt), item.bytes)
    }
    connection.exec('COMMIT')
  } catch (error) { connection.exec('ROLLBACK'); throw error }
  return replay(receiptFor(id)!, prompt)
}
