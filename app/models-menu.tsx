import { discoveryViews, languageModels, playgroundUrl } from '../lib/language-models'

export function ModelsMenu() {
  return <>
    <div className="image-modes">
      <a href="/models"><img src="/studies/chrome.webp" alt="" /><strong>Model Catalog</strong></a>
      <a href="/models/playground"><img src="/studies/iris.webp" alt="" /><strong>Playground</strong></a>
    </div>
    <div className="image-menu-columns">
      <section aria-labelledby="model-discovery-title">
        <h2 id="model-discovery-title">Explore</h2>
        <div className="image-features">{discoveryViews.map(([id,name]) =>
          <a key={id} href={'/models/' + id}>{name}</a>)}</div>
      </section>
      <section aria-labelledby="language-models-title">
        <h2 id="language-models-title">Models <small>Preview</small></h2>
        <div className="image-features">{languageModels.map(model =>
          <a key={model.id} href={playgroundUrl(model.id)}>{model.name}</a>)}</div>
      </section>
    </div>
  </>
}
