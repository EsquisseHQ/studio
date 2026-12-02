'use client'

import { useState } from 'react'
import { benchmarkRelease, catalogModels, playgroundUrl } from '../../lib/language-models'
import './language-catalog.css'

const currency = new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD', maximumFractionDigits: 7})
type SortColumn = 'score' | 'price'
type SortDirection = 'ascending' | 'descending'

const headingIcons = {
  model: 'm12 3 8 4.5-8 4.5-8-4.5L12 3Zm-8 9 8 4.5 8-4.5M4 16.5l8 4.5 8-4.5',
  index: 'M4 20h16M6 16v-4m5 4V8m5 8V4',
  input: 'M3 7h18v11H3zM6 11h1m3 0h1m3 0h1m3 0h.1M7 15h10',
  output: 'M4 5h16v12H9l-5 3V5Zm4 4h8m-8 4h5',
  cost: 'M3 6h16v13H3zM3 6l12-3v3m5 5h-5v4h5z',
  playground: 'M4 5h16v14H4zM4 9h16m-12 5h6'
}

function ColumnLabel({icon, children}: {icon: keyof typeof headingIcons; children: string}) {
  return <span className="llm-column-label"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={headingIcons[icon]}/></svg>{children}</span>
}

function validCount(text: string) {
  return text !== '' && Number.isSafeInteger(Number(text)) && Number(text) >= 0
}

export function LanguageCatalog() {
  const [input, setInput] = useState('10000')
  const [output, setOutput] = useState('2000')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<{column: SortColumn; direction: SortDirection}>({column: 'score', direction: 'descending'})
  const [selection, setSelection] = useState<string[]>([])

  const tokensValid = validCount(input) && validCount(output)
  const needle = query.trim().toLowerCase()
  const rows = catalogModels.map(model => {
    const inputCost = validCount(input) && model.input !== null ? Number(input) * model.input / 1_000_000 : null
    const outputCost = validCount(output) && model.output !== null ? Number(output) * model.output / 1_000_000 : null
    const cost = inputCost !== null && outputCost !== null ? inputCost + outputCost : null
    return {model, inputCost, outputCost, cost}
  }).filter(({model}) =>
    (model.name + ' ' + model.provider + ' ' + model.effort).toLowerCase().includes(needle)
  ).sort((a, b) => {
    if (sort.column === 'price' && (a.cost === null || b.cost === null)) {
      return Number(a.cost === null) - Number(b.cost === null) || b.model.score - a.model.score
    }
    const difference = sort.column === 'score' ? a.model.score - b.model.score : Number(a.cost) - Number(b.cost)
    return (sort.direction === 'ascending' ? difference : -difference) || b.model.score - a.model.score
  })

  function nextDirection(column: SortColumn): SortDirection {
    if (sort.column === column) return sort.direction === 'ascending' ? 'descending' : 'ascending'
    return column === 'price' ? 'ascending' : 'descending'
  }

  function sortHeading(column: SortColumn, label: string) {
    const direction = nextDirection(column)
    return <th scope="col" aria-sort={sort.column === column ? sort.direction : 'none'}>
      <button type="button" title={`Sort by ${label}, ${direction}`} onClick={() => setSort({column, direction})}>
        <ColumnLabel icon={column === 'score' ? 'index' : 'cost'}>{label}</ColumnLabel>
      </button>
    </th>
  }

  function toggle(id: string) {
    setSelection(ids => ids.includes(id) ? ids.filter(item => item !== id) : ids.length < 2 ? [...ids, id] : ids)
  }

  return <section className="llm-catalog" aria-label="Language model catalog">
    <div className="llm-toolbar">
      <label className="llm-search"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 4.7 4.7"/></svg>
        <input type="search" aria-label="Find a model" placeholder="Search models or providers…" value={query} onChange={e => setQuery(e.target.value)}/>
      </label>
      <span className="llm-count" role="status">{query ? rows.length + ' of ' : ''}{catalogModels.length} models</span>
    </div>
    {!tokensValid && <p role="status">Enter a whole number of zero or more for each token count.</p>}
    <div className="llm-sheet" role="region" aria-label="Model prices" tabIndex={0}><table aria-label="Language models">
      <thead><tr><th scope="col"><ColumnLabel icon="model">Model</ColumnLabel></th>
        {sortHeading('score', 'AA Intelligence Index')}
        <th scope="col"><label className="llm-token-count"><ColumnLabel icon="input">Input tokens</ColumnLabel><input type="number" min="0" step="1" value={input} aria-invalid={!validCount(input)} onChange={e => setInput(e.target.value)}/></label></th>
        <th scope="col"><label className="llm-token-count"><ColumnLabel icon="output">Output tokens</ColumnLabel><input type="number" min="0" step="1" value={output} aria-invalid={!validCount(output)} onChange={e => setOutput(e.target.value)}/></label></th>
        {sortHeading('price', 'Est. cost')}
        <th scope="col"><ColumnLabel icon="playground">Playground</ColumnLabel></th></tr></thead>
      <tbody>{rows.map(({model, cost, inputCost, outputCost}) => <tr key={model.id}>
        <th scope="row"><label className="llm-identity"><input type="checkbox" checked={selection.includes(model.id)}
          disabled={selection.length === 2 && !selection.includes(model.id)} aria-label={'Compare ' + model.name} onChange={() => toggle(model.id)}/>
          <span className="llm-mark" data-provider={model.provider}><img src={'/model-creators/' + model.icon} alt="" width="24" height="24"/></span>
          <span>{model.name}<small>{[model.provider, model.effort, model.slug === 'claude-opus-5-5' && 'Default fallback'].filter(Boolean).join(' · ')}</small></span></label></th>
        <td><a className="llm-score" href={model.source} title={'Artificial Analysis Intelligence Index v' + benchmarkRelease.version}>{model.score} <small>pts</small></a></td>
        <td className="llm-token-cost">{inputCost !== null ? currency.format(inputCost) : '—'}</td>
        <td className="llm-token-cost">{outputCost !== null ? currency.format(outputCost) : '—'}</td>
        <td><details><summary aria-label={'Price details for ' + model.name}>{cost !== null ? currency.format(cost) : '—'}</summary>
          <div className="llm-price-note">
            {model.input === null || model.output === null ? <span>Public pricing unavailable.</span> : <>
              <span>Input · {currency.format(model.input)} / 1M</span><span>Output · {currency.format(model.output)} / 1M</span>
            </>}
            <span>Uncached tokens. Include reasoning in output.</span>
            <span>Esquisse preview fee · $0.00</span>
            <a href={model.source}>Source rates</a>
          </div></details></td>
        <td><a className="llm-try" href={playgroundUrl(model.id)} aria-label={'Try ' + model.name}>Try</a></td>
      </tr>)}</tbody></table>
      {!rows.length && <div className="llm-empty"><strong>No matching models</strong><button onClick={() => setQuery('')}>Clear search</button></div>}
    </div>
    {selection.length > 0 && <div className="llm-compare" aria-label="Selected models">
      {selection.map(id => {const model = catalogModels.find(m => m.id === id)!
        return <button key={id} onClick={() => toggle(id)} aria-label={'Remove ' + model.name}>{model.name} ×</button>
      })}
      {selection.length === 2 ? <a href={playgroundUrl(selection[0], selection[1])}>Compare in Playground</a> : <span>Select one more model to compare.</span>}
    </div>}
  </section>
}
