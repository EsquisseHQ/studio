import {catalogModels} from './language-models'

export type Effort = 'Off'|'On'|'Minimal'|'Low'|'Medium'|'High'|'Extra high'|'Max'
type Profile = {levels:readonly Effort[];initial:Effort}
function scale(initial:Effort,...levels:Effort[]):Profile {
  return {levels,initial}
}

// These are request-preview controls. The benchmark effort in the catalog
// describes a single run, not the set of supported values.
const standard=scale('High','Low','Medium','High')
const extended=scale('High','Low','Medium','High','Extra high')
const full=scale('Medium','Low','Medium','High','Extra high','Max')
const sixLevels=scale('Medium','Minimal',...full.levels)
const profiles:Record<string,Profile|undefined>={
  auto:sixLevels,
  'gpt-6-2-astra':full,
  'gpt-6-2-sol':full,
  'gpt-6-1-terra':scale('Medium','Off',...full.levels),
  'gpt-6-luna':scale('Medium','Off',...full.levels),
  'claude-fable-5-2':scale('High',...full.levels),
  'claude-opus-5-5':full,
  'claude-sonnet-5-5':scale('High',...full.levels),
  'claude-haiku-5-5':full,
  'gemini-4-neon':extended,
  'gemini-4-carbon':scale('Medium',...standard.levels),
  'gemini-4-hydrogen':extended,
  'muse-wonder':sixLevels,
  'muse-ember':sixLevels,
  'reflection-beam':scale('Max',...sixLevels.levels),
  'inkling-2-small':extended,
  'kimi-k3-1-pro':scale('Max','Low','High','Max'),
  'deepseek-v4-1-flash-1017':scale('High','Off','Low','High','Max'),
  'qwen4-max':scale('High','Low','High','Extra high'),
  'qwen3-8-27b':scale('Extra high','Low','Medium','Extra high'),
  'step-5':standard,
  'grok-4-7':extended,
  'tencent-hy4':scale('High','Off','High'),
  'ernie-5-5-flash':scale('High','Off',...standard.levels),
  'mimo-v2-6-pro':scale('On','Off','On'),
  'mistral-large-4':standard,
  'k2-horizon-375b-a23b':standard,
  'nemotron-3-5-super-vl':scale('High','Off','Low','High')
}

function profile(id:string){
  return profiles[catalogModels.find(m=>m.id===id)?.slug??id]
}

export function reasoningFor(primary:string,second:string,preferred?:Effort){
  const first=profile(primary)
  if(!first)return
  const other=second?profile(second):first
  if(!other)return
  const levels=first.levels.filter(level=>other.levels.includes(level))
  if(levels.length<2)return
  const initial=levels.includes(first.initial)?first.initial:levels.includes('High')?'High':levels[0]
  return {levels,initial,value:preferred&&levels.includes(preferred)?preferred:initial}
}
