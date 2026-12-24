import { useCopy } from './i18n'
import Link from 'next/link'
import { catalogModels } from '../lib/language-models'
import { RegieMark } from './agent/regie-mark'
import { VideoIcon } from './video/video-media'

const features = [
  ['skills', 'Skills', 'auto'],
  ['plugins', 'Plugins', 'puzzle'],
  ['connectors', 'Connectors', 'workflow']
] as const

const shortcuts = [
  ['gpt-6-2-astra', 'GPT'],
  ['claude-opus-5-5', 'Claude Opus'],
  ['gemini-4-neon', 'Gemini']
].flatMap(([slug, label]) => {
  const model = catalogModels.find(item => item.slug === slug)
  return model ? [{...model, label}] : []
})

export function AgentMenu() {
  const ui=useCopy()
  return <>
    <div className="image-modes agent-mode">
      <Link href="/agent" scroll={false}>
        <strong><RegieMark/>Régie</strong>
      </Link>
    </div>
    <div className="image-menu-columns">
      <section aria-labelledby="agent-features-title">
        <h2 id="agent-features-title">{ui("Features")}</h2>
        <div className="image-features">
          {features.map(([view, label, icon]) => <Link key={view} href={'/agent?view='+view} scroll={false}>
            <span className="agent-glyph" data-feature={view}><VideoIcon name={icon}/></span>
            {ui(label)}
          </Link>)}
        </div>
      </section>
      <section aria-labelledby="agent-models-title">
        <h2 id="agent-models-title">{ui("Models")}</h2>
        <div className="image-features">
          {shortcuts.map(model => <Link key={model.id} href={'/agent?model='+model.id} title={model.name} scroll={false}>
            <span className="agent-glyph"><img src={'/model-creators/'+model.icon} width="19" height="19" alt=""/></span>
            {model.label}
          </Link>)}
        </div>
      </section>
    </div>
  </>
}
