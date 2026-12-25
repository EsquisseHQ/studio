import { EsquisseMark } from '../esquisse-mark'
import { falModels } from '../../lib/fal-models'
import type { StudioModelId } from '../../lib/studio-image-models'

const creatorByFamily = { gpt: 'openai', banana: 'google', seedream: 'bytedance' }

export function ModelMark({id}: {id: StudioModelId}) {
  if (id === 'demo') return <EsquisseMark className="model-mark model-esquisse"/>
  const creator = id === 'flux' ? 'flux' : id === 'nano-banana-pro' ? 'google' : creatorByFamily[falModels[id].family]
  return <span aria-hidden="true" className="model-mark model-symbol">
    <span className="creator-glyph" style={{maskImage: `url(/model-creators/${creator}.svg)`}} />
  </span>
}
