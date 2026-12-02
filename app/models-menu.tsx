import { discoveryViews, languageModels } from '../lib/language-models'
import { PendingList } from './pending-menu'

export function ModelsMenu() {
  return <>
    <div className="image-modes">
      <a href="/models/playground"><img src="/studies/iris.webp" alt="" /><strong>Playground</strong></a>
      <a href="/models"><img src="/studies/chrome.webp" alt="" /><strong>Model Catalog</strong></a>
    </div>
    <div className="image-menu-columns">
      <section aria-labelledby="model-discovery-title">
        <h2 id="model-discovery-title">Explore</h2>
        <PendingList names={discoveryViews.map(([,name]) => name)} />
      </section>
      <section aria-labelledby="language-models-title">
        <h2 id="language-models-title">Models</h2>
        <PendingList names={languageModels.map(model => model.name)} />
      </section>
    </div>
  </>
}
