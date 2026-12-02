import { notFound } from 'next/navigation'
import { Navigation } from '../../navigation'
import { discoveryViews, languageModels, playgroundUrl } from '../../../lib/language-models'
import { Playground } from '../playground'

export default async function Page({params, searchParams}: {
  params: Promise<{section:string}>
  searchParams: Promise<{model?:string; compare?:string; mode?:string}>
}) {
  const {section} = await params
  const title = section === 'playground' ? 'Playground' : discoveryViews.find(([id]) => id === section)?.[1]
  if (!title) notFound()
  const {model, compare, mode} = await searchParams
  if (section === 'playground') return <><Navigation /><Playground key={JSON.stringify([model, compare, mode])}
    initialModel={model} initialCompare={compare} initialMode={mode === 'battle' ? 'battle' : mode === 'classic' || model || compare ? 'classic' : 'agent'} /></>
  return <><Navigation /><main className="workspace directory">
    <div className="page-head"><h1>{title}</h1><a className="quiet-link" href="/models">Model Catalog</a></div>
    {section === 'providers' && <><p className="pricing-intro">Model developers listed in the catalog. API connections are pending.</p>
      <div className="provider-list">{languageModels.map(m => <section key={m.id}><h2>{m.provider}</h2>
        <a href={playgroundUrl(m.id)}>{m.name}<small>Preview</small></a></section>)}</div></>}
    {section === 'benchmarks' && <article className="screen model-copy"><small>Proposed agent task</small><h2>Prepare a video quote</h2>
      <p>Given a brief and a table of model prices, choose the lowest-cost option that meets the format and duration requirements. Return the provider cost, studio fee and total.</p>
      <div className="model-foot"><span>Measures: task completion, tool calls and total cost</span><strong>Awaiting first run</strong></div>
    </article>}
    {section === 'rankings' && <div className="screen model-copy"><h2>No rankings yet</h2>
      <p>Rankings will link each score to the task, model version and measured runs behind it.</p>
      <a className="quiet-link" href="/models/benchmarks">Explore benchmarks</a></div>}
  </main></>
}
