import type { CreationModelId } from '../../lib/studio-image-models'

const marks = {
  'muse-image-2.0':['#589cff','M12 12C9 7 8 6 6 6C3 6 1.5 12 1.5 15C1.5 19 6 20 9 15L15 7.5C19 2 22.5 11 22.5 15C22.5 19 18 20 15 16Z'],
  'esquisse-bloom':['#eb98ce','M12 3C10 10 10 10 3 12C10 14 10 14 12 21C14 14 14 14 21 12C14 10 14 10 12 3Z'],
  'esquisse-grain':['#e6b075','M4 5h16v14H4zM8 5v14m8-14v14M4 10h4m8 0h4M4 14h4m8 0h4'],
  'esquisse-ink':['#91bdf8','M12 3C10 7 5 11 5 15a7 7 0 0 0 14 0C19 11 14 7 12 3ZM9 15q0 3 3 3']
}
export function ModelMark({id}: {id: CreationModelId}) {
  const [color,path]=marks[id]
  return <span aria-hidden="true" className="model-mark model-symbol">
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke={color} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"><path d={path}/></svg>
  </span>
}
