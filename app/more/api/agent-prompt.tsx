'use client'
import { useCopy } from '../../i18n'

import { useState } from 'react'

const prompt = [
  'Help me generate my first image with the Esquisse Studio API.',
  'Use the server-side conventions of my app. If I am starting from scratch, create a minimal runnable example.',
  'Read ESQUISSE_URL and ESQUISSE_API_KEY from the server environment. Send a JSON POST to /v1/images/generations with Authorization: Bearer <key> and an Idempotency-Key unique to this generation.',
  'Start with {"model":"esquisse-bloom","prompt":"Amber glass in morning light"} to test with the free simulator. Reuse the same key and payload on retry, including when a request returns HTTP 202.',
  'On success, resolve image_url against ESQUISSE_URL, download it with the same Bearer key and retain the receipt. Show me the result and how to run the example again.',
].join('\n\n')

export function AgentPrompt({numbered=true}:{numbered?:boolean}) {
  const ui=useCopy()
  const [status,setStatus] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(prompt)
      setStatus('Prompt copied.')
    } catch {
      setStatus('Select the prompt below and copy it manually.')
    }
  }
  return <article className="quick-card">
    <header>{numbered && <span className="quick-step" aria-hidden="true">1</span>}
      <div><h2>{ui("Send the prompt to your agent")}</h2><p>{ui("Generate your first image with the API.")}</p></div>
      <button className="api-create" onClick={copy}><svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3"/></svg>{ui("Copy agent prompt")}</button>
    </header>
    <pre className="quick-prompt" tabIndex={0} aria-label="Integration prompt">{prompt}</pre>
    <p className="quick-copy-status" role="status">{status}</p>
  </article>
}
