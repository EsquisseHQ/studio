import { defineConfig } from '@playwright/test'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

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
      GOOGLE_CLIENT_ID: 'test-only.apps.googleusercontent.com',
      GOOGLE_CLIENT_SECRET: 'test-only',
      NODE_OPTIONS: [process.env.NODE_OPTIONS, '--require=./tests/mock-bfl.cjs'].filter(Boolean).join(' ')
    }
  }
})
