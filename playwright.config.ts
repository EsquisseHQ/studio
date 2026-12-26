import { defineConfig } from '@playwright/test'
import { existsSync, mkdtempSync, readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'
import { tmpdir } from 'node:os'
import path from 'node:path'

// Mirror only the public build setting in test workers, never the local credentials.
if (existsSync('.env.local'))
  process.env.NEXT_PUBLIC_MUSE_SUPPLIER ??= parseEnv(readFileSync('.env.local','utf8')).NEXT_PUBLIC_MUSE_SUPPLIER ?? 'meta'
const port = Number(process.env.ESQUISSE_TEST_PORT || 3489)
const baseURL = 'http://127.0.0.1:' + port
// Workers inherit this path, so they can check how many submissions reached the stub.
process.env.ESQUISSE_TEST_CALLS ||= path.join(mkdtempSync(path.join(tmpdir(), 'esquisse-calls-')), 'calls.jsonl')
process.env.ESQUISSE_TEST_DATA_DIR ||= mkdtempSync(path.join(tmpdir(), 'esquisse-test-'))
export default defineConfig({
  testDir: './tests',
  retries: process.env.CI ? 1 : 0,
  use: { baseURL, channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    // Each concurrent browser represents a different visitor on the loopback server.
    extraHTTPHeaders: { 'X-Forwarded-For': '192.0.2.' + (100 + Number(process.env.TEST_WORKER_INDEX || 0)) },
    trace: 'on-first-retry' },
  webServer: {
    command: 'node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port ' + port,
    url: baseURL,
    env: {
      ESQUISSE_DATA_DIR: process.env.ESQUISSE_TEST_DATA_DIR,
      RENDERGRID_API_KEY: 'test-grid',
      ESQUISSE_API_MARKUP_CENTS: '2',
      ESQUISSE_TEST_CALLS: process.env.ESQUISSE_TEST_CALLS,
      BFL_API_KEY: 'test-only',
      META_MODEL_API_KEY: 'test-only',
      TOAPIS_API_KEY: 'test-only',
      ESQUISSE_MUSE_PILOT_USER_ID: 'muse-test-pilot',
      ESQUISSE_ADMIN_USER_ID: 'local-test-admin',
      ESQUISSE_WALLET_MODE: process.env.ESQUISSE_TEST_WALLET==='local'?'local':process.env.ESQUISSE_TEST_WALLET==='stancer'?'test':'',
      ESQUISSE_CHECKOUT_PROVIDER: process.env.ESQUISSE_TEST_WALLET==='stancer'?'stancer':'stripe',
      STANCER_SECRET_KEY: process.env.ESQUISSE_TEST_WALLET==='stancer'?'stest_fixture':'',
      STANCER_WEBHOOK_SECRET: process.env.ESQUISSE_TEST_WALLET==='stancer'?'ab'.repeat(32):'',
      STRIPE_SECRET_KEY: '',
      STRIPE_WEBHOOK_SECRET: '',
      RESEND_API_KEY: '',
      ESQUISSE_MAIL_FROM: '',
      GOOGLE_CLIENT_ID: 'test-only.apps.googleusercontent.com',
      GOOGLE_CLIENT_SECRET: 'test-only',
      NODE_OPTIONS: [process.env.NODE_OPTIONS, '--require=./tests/mock-bfl.cjs'].filter(Boolean).join(' ')
    }
  }
})
