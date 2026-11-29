import { agentTools } from '../lib/agent-tools'
import { languageModels, playgroundUrl } from '../lib/language-models'

export function AgentMenu() {
  return <>
    <div className="image-modes agent-mode">
      <a href="/agent"><strong>Agentic</strong></a>
    </div>
    <div className="image-menu-columns">
      <section aria-labelledby="agent-tools-title">
        <h2 id="agent-tools-title">Tools <small>Planned</small></h2>
        <div className="image-features">{agentTools.map(tool =>
          <a key={tool.id} href={'/agent?tool=' + tool.id}>{tool.name}</a>)}</div>
      </section>
      <section aria-labelledby="agent-models-title">
        <h2 id="agent-models-title">Models <small>Preview</small></h2>
        <div className="image-features">{languageModels.map(model =>
          <a key={model.id} href={playgroundUrl(model.id)}>{model.name}</a>)}</div>
      </section>
    </div>
  </>
}
