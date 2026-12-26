'use client'
import { useCopy } from '../../i18n'

import { Money } from '../../display-currency'
import { managedFee } from '../../../lib/usage-pricing'
import { useState } from 'react'
import { defaultImageModel, sampleCost } from '../../../lib/studio-image-models'
import { CommunityIcon } from '../../community/icons'

export function ExampleQuote() {
  const ui=useCopy()
  const [size,select] = useState('1K')
  const cost = sampleCost(defaultImageModel.id,size)
  return <div className="os-quote">
    <div className="os-quote-head">
      <strong>{defaultImageModel.name}</strong>
      <div role="group" aria-label={ui("Example resolution")}>
        {['1K','4K'].map(value=><button key={value} aria-pressed={value===size}
          onClick={()=>select(value)}>{value}</button>)}
      </div>
    </div>
    <small>{ui("Example quote · 1 image · 1:1")}</small>
    <dl aria-live="polite" aria-atomic="true">
      <div><dt>Esquisse Bloom</dt><dd><Money cents={cost}/></dd></div>
      <div><dt>Esquisse fee</dt><dd><Money cents={managedFee(cost)}/></dd></div>
      <div><dt>{ui("Total before tax")}</dt><dd><Money cents={cost+managedFee(cost)}/></dd></div>
    </dl>
  </div>
}

export function Terminal({repo}:{repo:string}) {
  const ui=useCopy()
  const commands = ['git clone '+repo+'.git','cd esquisse','pnpm install --frozen-lockfile','pnpm dev']
  const [status,setStatus] = useState('Copy')
  async function copy(){
    try {
      await navigator.clipboard.writeText(commands.join('\n'))
      setStatus('Copied')
    } catch {
      setStatus('Select the commands to copy them manually.')
    }
  }
  return <div className="os-terminal">
    <div><span>{ui("Terminal")}</span>
      <button onClick={copy} aria-label={ui("Copy setup commands")}>
        <CommunityIcon name={status==='Copied'?'check':'copy'}/>{status==='Copied'?ui("Copied"):ui("Copy")}
      </button>
    </div>
    <pre><code>{commands.map(line=><span key={line}>{line}</span>)}</code></pre>
    <span role="status" className={status==='Copied'?'os-sr':undefined}>{status==='Copy'?'':status==='Copied'?ui("Commands copied"):status}</span>
  </div>
}
