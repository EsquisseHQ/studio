import { useCopy } from './i18n'
import { useRef, useState } from 'react'
import { catalogModels, playgroundUrl } from '../lib/language-models'
import { translator, useLanguage } from './language'
import { BattleIcon } from './models/battle-icon'
import { ProviderMark } from './models/provider-mark'

const previewCount = 5

export function ModelsMenu() {
  const ui=useCopy()
  const [expanded, setExpanded] = useState(false)
  const firstExtra = useRef<HTMLAnchorElement>(null)
  const t = translator(useLanguage())
  const models = expanded ? catalogModels : catalogModels.slice(0, previewCount)
  return <>
    <div className="image-modes">
      <a href="/models/playground"><img src="/studies/iris.webp" alt="" /><strong>{ui("Playground")}</strong></a>
      <a href="/models"><img src="/studies/chrome.webp" alt="" /><strong>{ui("Model Catalog")}</strong></a>
    </div>
    <div className="image-menu-columns">
      <section aria-labelledby="model-discovery-title">
        <h2 id="model-discovery-title">{ui("Explore")}</h2>
        <div className="image-features">
          <a href="/models/playground?mode=battle"><BattleIcon/><span>{ui("Battle")}</span></a>
        </div>
      </section>
      <section aria-labelledby="language-models-title">
        <h2 id="language-models-title">{ui("Models")}</h2>
        <ul id="language-model-shortcuts" className="image-features image-shortcuts">
          {models.map((model,index) => <li key={model.id}>
            <a href={playgroundUrl(model.id)} ref={index === previewCount ? firstExtra : undefined}>
              <ProviderMark icon={model.icon}/>
              <span>{model.name}</span>
            </a>
          </li>)}
        </ul>
        {catalogModels.length > previewCount && <button className="image-model-more" type="button"
          aria-expanded={expanded} aria-controls="language-model-shortcuts" onClick={event => {
            setExpanded(!expanded)
            if (!expanded && event.detail === 0) requestAnimationFrame(() => firstExtra.current?.focus())
          }}>
          {t(expanded ? 'Less' : 'More')}
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>}
      </section>
    </div>
  </>
}
