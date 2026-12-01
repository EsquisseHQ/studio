import { discoveryViews, languageModels } from '../lib/language-models'
import { PendingCard, PendingList } from './pending-menu'

export function ModelsMenu() {
  return <>
    <div className="image-modes">
      <PendingCard name="Model Catalog"><img src="/studies/chrome.webp" alt="" /></PendingCard>
      <PendingCard name="Playground"><img src="/studies/iris.webp" alt="" /></PendingCard>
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
