'use client'

import { useState } from 'react'
import { languageModels } from '../../lib/language-models'

export function Playground({initialModel}: {initialModel?: string}) {
  const [primary, setPrimary] = useState<string>(languageModels.find(m => m.id === initialModel)?.id || languageModels[0].id)
  const [second, setSecond] = useState('')
  const [prompt, setPrompt] = useState('')
  const [preview, setPreview] = useState(false)
  const selected = [primary, second].filter(Boolean).map(id => languageModels.find(m => m.id === id)!)
  return <>
    <form className="screen audio-preview" onSubmit={e => { e.preventDefault(); setPreview(true) }}
      onChange={() => setPreview(false)}>
      <p>Prepare one prompt for one or two model families. This preview stays in your browser.</p>
      <label>Model<select value={primary} onChange={e => {
        setPrimary(e.target.value)
        if (second === e.target.value) setSecond('')
      }}>{languageModels.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
      <label>Compare with<select value={second} onChange={e => setSecond(e.target.value)}>
        <option value="">Single model</option>
        {languageModels.filter(m => m.id !== primary).map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
      </select></label>
      <label>Prompt<textarea rows={4} value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="Give the models a task…" /></label>
      <button className="primary-light" disabled={!prompt.trim()}>Preview request</button>
    </form>
    {preview && <section className="provider-list" aria-label="Request preview">{selected.map(m => <section key={m.id}>
      <small>{m.provider} · Request preview</small><h2>{m.name}</h2><p className="request-prompt">{prompt.trim()}</p>
      <p className="studio-note">Live inference is awaiting a provider connection.</p>
    </section>)}</section>}
  </>
}
