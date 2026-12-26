import { museUnavailable, submitMuse } from './muse-provider'
import { initializeMuseCosts, museMeter } from './muse-costs'
import {initializeWallet,reserveMuse,settleMuse,unitMicros,walletFor} from './studio-wallet'
import { museModel, museSupplier, museCost, imageModel, isStudioImage, sampleCost } from './studio-image-models'
import { managedFee } from './usage-pricing'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { createHash, randomUUID } from 'node:crypto'
import sharp from 'sharp'
import { displayReceipt, fluxRate, type AttemptStatus, type FileFormat, type Format, type Quote, type Receipt, type ReferenceInfo } from './types'
import { fluxProviderCents, trialFeeCents } from './catalog'
import { pollFlux, submitFlux } from './bfl'
import { nanoUnavailable, nanoTimeout, submitNano } from './nano-provider'
import { falModels, falPrice, isFalModel, type FalModelId } from './fal-models'
import { falUnavailable, submitFal } from './fal-provider'
import { isNanoRoute, nanoRoutes, nanoPrice, supplierVersion, type NanoRoute } from './nano-routes'
import { seedSuppliers } from './supplier-registry'
import { formatSize, type ImageModelId } from './image-formats'
import { compatibleSettings, defaults, outputSize, type ImageSettings } from './image-settings'
import { demoSource, renderDemo } from './demo-render'

import { initializeApi, apiBalance, apiMarkupCents } from './api-store'

const local = globalThis as typeof globalThis & { esquisseGatewayDb?: DatabaseSync }
export function db() {
  if (local.esquisseGatewayDb) {
    initializeApi(local.esquisseGatewayDb)
    initializeMuseCosts(local.esquisseGatewayDb)
    initializeWallet(local.esquisseGatewayDb)
    return local.esquisseGatewayDb
  }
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
    CREATE TABLE IF NOT EXISTS nano_attempts (
      id TEXT PRIMARY KEY REFERENCES quotes(id), prompt TEXT NOT NULL, started INTEGER NOT NULL, state TEXT NOT NULL, message TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS flux_attempts (
      id TEXT PRIMARY KEY REFERENCES quotes(id), prompt TEXT NOT NULL, started INTEGER NOT NULL,
      state TEXT NOT NULL, request_id TEXT, polling_url TEXT, message TEXT);`)
  seedSuppliers(connection)
  initializeApi(connection)
  initializeMuseCosts(connection)
  initializeWallet(connection)
  local.esquisseGatewayDb = connection
  return connection
}
export class StudioError extends Error {
  constructor(readonly status: number, message: string) { super(message) }
}
export function quoteFor(format: Format, model: ImageModelId = 'demo', fileFormat: FileFormat = 'png', references?: ReferenceInfo[], settings: ImageSettings = defaults, userId: string | null = null, api = false): Quote {
  const simulated = isStudioImage(model)
  const muse = model===museModel.id
  if (muse && (api || fileFormat!=='png')) throw new StudioError(400,'Muse is available in Image Studio with PNG output only.')
  const live = !simulated && model !== 'demo'
  const nano = isNanoRoute(model) ? nanoRoutes[model] : undefined
  const size = formatSize(model, format)
  if (!size) throw new StudioError(400, 'This model does not support the selected aspect ratio.')
  const demoCents = size !== 'reference' && size[0] * size[1] > 1024 * 1024 ? 5 : 4
  const allowed = compatibleSettings(model, fileFormat, settings)
  if (Object.entries(settings).some(([key, value]) => allowed[key as keyof ImageSettings] !== value))
    throw new StudioError(400, 'These image settings are unavailable for this model or file format.')
  if (api && isFalModel(model)) throw new StudioError(403,'This model is available in Image Studio only.')
  const unitCents = isFalModel(model) ? falPrice(model,settings.resolution,format,references?.length) : null
  const providerCents = muse ? museCost(settings.resolution,settings.count) : simulated ? (api ? 0 : sampleCost(model,settings.resolution)*settings.count) : isFalModel(model) ? (unitCents === null ? null : unitCents * settings.count) :
    api && model === 'demo' ? 0 : isNanoRoute(model) ? nanoPrice(model, settings.resolution) : (live ? fluxProviderCents : demoCents) * settings.count
  const studioCents = muse || (simulated && api) ? 0 : model==='demo' ? (api ? 0 : trialFeeCents * settings.count)
    : providerCents===null ? 0 : managedFee(providerCents,api ? apiMarkupCents() : undefined)
  const quote: Quote = { id: randomUUID(), format, modelId: model, ...(api ? {api: true} : {}), ...(nano ? {supplier: nano.supplier, estimated: nano.estimated} : {}), ...(muse ? {supplier:museSupplier} : {}), rate: muse ? museSupplier.toLowerCase()+'-muse-image-2.0-usd-v1' : nano ? model + '-' + supplierVersion : live ? fluxRate : 'demo-v1', currency: simulated || live || api ? 'USD' : 'EUR', providerCents,
    ...(isFalModel(model) ? {supplier:'fal', rate:'fal-' + model + '-v1'} : {}),
    settings:allowed, studioCents, fileFormat, ...(references?.length ? {references} : {}), taxCents: 0, totalCents: providerCents === null ? null : providerCents + studioCents, expiresAt: new Date(Date.now() + 900_000).toISOString() }
  const wallet=muse?walletFor(userId):undefined
  if(wallet){
    quote.wallet=wallet
    const total=unitMicros(allowed.resolution)*allowed.count
    quote.totalCents=total/10000
    quote.studioCents=(total-Math.round(quote.providerCents!*10000))/10000
    quote.rate+='-wallet-v1'
  }
  const connection = db()
  connection.exec('SAVEPOINT save_quote')
  try {
    connection.prepare('INSERT INTO quotes VALUES (?, ?)').run(quote.id, JSON.stringify(quote))
    if (userId) connection.prepare('INSERT INTO render_owners VALUES (?, ?)').run(quote.id, userId)
    connection.exec('RELEASE save_quote')
  } catch (error) { connection.exec('ROLLBACK TO save_quote; RELEASE save_quote'); throw error }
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
  const nano = db().prepare('SELECT state, started, message FROM nano_attempts WHERE id=?').get(id)
  if (nano) {
    if (nano.state === 'pending' && Date.now() - Number(nano.started) > nanoTimeout + 30_000)
      return {id, state: 'review', message: 'Check the supplier account before starting a new attempt.'}
    return {id, state: nano.state as AttemptStatus['state'], message: String(nano.message)}
  }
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

async function referenceType(image: Buffer) {
  const meta = await sharp(image, {limitInputPixels: 1024 * 1024}).metadata()
  if (!['jpeg','webp','png'].includes(meta.format) || (meta.pages ?? 1) > 1 || meta.width > 1024 || meta.height > 1024)
    throw new Error('Invalid reference')
  return 'image/' + meta.format
}

async function generatePilotImage(route: NanoRoute | FalModelId | typeof museModel.id, quote: Quote, prompt: string, buffers: Buffer[]) {
  const connection = db()
  const owner = connection.prepare('SELECT user_id FROM render_owners WHERE quote_id=?').get(quote.id)
  if (quote.api && !connection.prepare("SELECT 1 FROM image_supplier_channels WHERE version=? AND supplier=? AND api='enabled'").get(supplierVersion,quote.supplier!))
    throw new StudioError(403, 'Supplier unavailable through the Esquisse API.')
  const userId = owner ? String(owner.user_id) : null
  if(route===museModel.id && quote.wallet!==walletFor(userId))
    throw new StudioError(409,'Studio billing changed. Refresh the quote.')
  if(route===museModel.id && quote.supplier!==museSupplier)
    throw new StudioError(409,'Muse supplier changed. Refresh the quote before generating.')
  const unavailable = route===museModel.id ? museUnavailable(userId) : isFalModel(route) ? falUnavailable(userId) : nanoUnavailable(route,userId,quote.api)
  if (unavailable) throw new StudioError(403, unavailable)
  const refs = await Promise.all(buffers.map(async buffer => {
    try { return {mimeType: await referenceType(buffer), data: buffer.toString('base64')} }
    catch { throw new StudioError(400, 'Choose a valid reference image.') }
  }))
  connection.exec('BEGIN IMMEDIATE')
  let claim
  try {
    if (quote.api && !connection.prepare('SELECT 1 FROM nano_attempts WHERE id=?').get(quote.id)
      && (quote.totalCents === null || apiBalance(connection, String(owner!.user_id)) < quote.totalCents))
      throw new StudioError(402, 'Insufficient Esquisse API credit.')
    claim = connection.prepare("INSERT OR IGNORE INTO nano_attempts VALUES (?,?,?,'pending',?)")
      .run(quote.id, prompt, Date.now(), 'Generating via ' + quote.supplier + '…')
    if(claim.changes && quote.wallet){
      const problem=reserveMuse(connection,userId!,quote)
      if(problem)throw new StudioError(402,problem)
    }
    connection.exec('COMMIT')
  } catch (error) { connection.exec('ROLLBACK'); throw error }
  if (!claim.changes) {
    const attempt = connection.prepare('SELECT prompt FROM nano_attempts WHERE id=?').get(quote.id)
    if (attempt?.prompt !== prompt) throw new StudioError(409, 'This quote has already been used.')
    return statusFor(quote.id)
  }
  try {
    const result = route===museModel.id ? await submitMuse(quote,prompt,refs,userId!,museMeter(connection,quote.id)) :
      isFalModel(route) ? await submitFal(route,quote,prompt,refs) : await submitNano(route, quote, prompt, refs)
    if (!result.ok) {
      settleMuse(connection,quote,0)
      connection.prepare("UPDATE nano_attempts SET state='failed', message=? WHERE id=?").run(result.error, quote.id)
      return statusFor(quote.id)
    }
    const receipt: Receipt = {id: quote.id, quote, prompt, model: route===museModel.id ? museModel.name : isFalModel(route) ? falModels[route].name : 'Nano Banana Pro · ' + quote.supplier, simulated: false,
      providerRequestId: result.requestId, chargedCents: quote.api ? quote.totalCents! : 0, createdAt: new Date().toISOString(), width: result.info.width, height: result.info.height,
      billing: {providerPayer: quote.api ? 'Esquisse' : 'Supplier account holder', providerQuotedCents: quote.providerCents, studioCollectedCents: quote.api ? quote.studioCents : 0}}
    if(quote.wallet){
      const delivered=1+(('variations' in result?result.variations?.length:0)??0)
      receipt.simulated=quote.wallet!=='live'
      receipt.chargedCents=receipt.simulated?0:unitMicros(quote.settings!.resolution)*delivered/10000
      receipt.billing!.providerPayer='Esquisse'
      receipt.billing!.studioCollectedCents=receipt.simulated?0:Math.round(quote.studioCents*10000/quote.settings!.count)*delivered/10000
    }
    const results = [{receipt, bytes:result.data}]
    for (const variant of ('variations' in result ? result.variations : []) ?? []) results.push({receipt:{...receipt, id:randomUUID(),
      ...('requestId' in variant && typeof variant.requestId==='string' ? {providerRequestId:variant.requestId} : {}),
      width:variant.info.width, height:variant.info.height}, bytes:variant.data})
    return saveResults(results)
  } catch {
    // No saved image means no customer debit. The attempt remains non-replayable.
    if(quote.wallet)connection.prepare('UPDATE studio_holds SET captured=0 WHERE id=? AND captured IS NULL').run(quote.id)
    connection.prepare("UPDATE nano_attempts SET state='review', message=? WHERE id=?")
      .run('Delivery is unconfirmed. Check your ' + quote.supplier + ' account before starting another generation.', quote.id)
    return statusFor(quote.id)
  }
}

async function referenceImage(images: Buffer[], live: boolean) {
  if (!images.length) return
  try {
    for (const image of images) await referenceType(image)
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

export async function generate(id: string, prompt: string, images: string[] = [], api = false) {
  const row = db().prepare('SELECT payload FROM quotes WHERE id = ?').get(id)
  if (!row) throw new StudioError(404, 'Quote not found.')
  const quote: Quote = JSON.parse(String(row.payload))
  if (Boolean(quote.api) !== api) throw new StudioError(403, 'Use the endpoint that issued this quote.')
  const refs = quote.references ?? []
  const buffers = images.map(image => Buffer.from(image, 'base64'))
  if (refs.length !== buffers.length || buffers.some((b, i) => createHash('sha256').update(b).digest('hex') !== refs[i].digest))
    throw new StudioError(409, 'The references changed. Refresh the quote before generating.')
  const previous = receiptFor(id)
  if (previous) return replay(previous, prompt)
  const existing = quote.modelId===museModel.id || isNanoRoute(quote.modelId) || isFalModel(quote.modelId) ? db().prepare('SELECT prompt FROM nano_attempts WHERE id=?').get(id) : attemptFor(id)
  if (existing) {
    if (existing.prompt !== prompt) throw new StudioError(409, 'This quote has already been used.')
    return statusFor(id)
  }
  if (Date.parse(quote.expiresAt) <= Date.now()) throw new StudioError(410, 'This quote has expired. Refresh it to get a new price.')
  if (quote.modelId===museModel.id) return generatePilotImage(museModel.id,quote,prompt,buffers)
  if (!isStudioImage(quote.modelId) && quote.modelId !== 'demo') throw new StudioError(410,'This model is no longer available. Request a new quote.')
  if (isNanoRoute(quote.modelId) || isFalModel(quote.modelId)) return generatePilotImage(quote.modelId, quote, prompt, buffers)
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
  const receipt: Receipt = { id, quote, prompt, model: imageModel(quote.modelId).name, simulated: true, chargedCents: 0,
    createdAt: new Date().toISOString(), width, height }
  const results: {receipt: Receipt; bytes: Buffer}[] = []
  for (let i = 0; i < settings.count; i++) {
    const bytes = await renderDemo(source, width, height, settings, quote.fileFormat ?? 'png', prompt, i, Boolean(reference))
    results.push({receipt:i ? {...receipt, id:randomUUID()} : receipt, bytes})
  }
  return saveResults(results)
}

function saveResults(results: {receipt: Receipt; bytes: Buffer}[]) {
  const {receipt} = results[0]
  const {id,prompt} = receipt
  const variants = results.slice(1)
  if (variants.length) receipt.variations = variants.map(item => item.receipt)
  const connection = db()
  connection.exec('BEGIN IMMEDIATE')
  try {
    const inserted = connection.prepare('INSERT OR IGNORE INTO jobs VALUES (?, ?, ?)').run(id, JSON.stringify(receipt), results[0].bytes)
    if(inserted.changes)settleMuse(connection,receipt.quote,results.length)
    if (inserted.changes && variants.length) {
      const save = connection.prepare('INSERT INTO variations VALUES (?, ?, ?, ?)')
      for (const item of variants) save.run(item.receipt.id, id, JSON.stringify(item.receipt), item.bytes)
    }
    connection.exec('COMMIT')
  } catch (error) { connection.exec('ROLLBACK'); throw error }
  return replay(receiptFor(id)!, prompt)
}
