export const draftTypes = ['image','video','speech','music'] as const
export type DraftType = typeof draftTypes[number]

const targets:Record<DraftType,string> = {
  image:'/image#prompt=', video:'/video#prompt=',
  speech:'/audio?mode=speech#canvasScript=', music:'/audio?mode=music#prompt='
}

export function draftLink(type:DraftType, prompt:string) {
  return targets[type] + encodeURIComponent(prompt.trim())
}
