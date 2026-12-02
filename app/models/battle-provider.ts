
import { catalogModels } from '../../lib/language-models'
import type { BattleTask, ChatMode } from './battle-toolbar'

export type Contender = { id: string; name: string; icon?: string }
export type Connection = { key: string; models: Contender[] }
export type Reply = { text: string; error?: string; pending?: boolean }
export type Round = {
  id: string; prompt: string; pair: Contender[]; replies: Reply[]; vote?: string; mode?: ChatMode
  files?: BattleFile[]; task?: BattleTask
}
export type BattleFile = {name:string; text:string}
export type BattleState = { pair: Contender[]; rounds: Round[]; task?:BattleTask; files?:BattleFile[]; mode?:ChatMode }

export const catalogPair = [catalogModels[1], catalogModels[2]]
const endpoint = 'https://openrouter.ai/api/v1'
const simplify = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '')

export async function connectBattle(key: string): Promise<Connection> {
  const headers = {Authorization: 'Bearer ' + key}
  const signal = AbortSignal.timeout(15000)
  const [identity, list] = await Promise.all([
    fetch(endpoint + '/key', {headers, signal, cache:'no-store'}),
    fetch(endpoint + '/models', {signal})
  ])
  if (!identity.ok) throw Error(identity.status === 401 ? 'Check your OpenRouter key and try again.' : 'OpenRouter could not verify this key.')
  if (!list.ok) throw Error('The model catalog could not be loaded.')
  const {data} = await list.json() as {data: {id:string; name:string; architecture?:{input_modalities?:string[]; output_modalities?:string[]}}[]}
  const models = data.filter(m => m.architecture?.input_modalities?.includes('text') && m.architecture.output_modalities?.includes('text') && !m.id.startsWith('openrouter/'))
    .map(m => {
      const provider = m.id.split('/')[0]
      const known = catalogModels.find(c => simplify(c.provider) === simplify(provider))
      return {id:m.id, name:m.name.replace(/^[^:]+:\s*/, ''), icon:known?.icon}
    })
  if (models.length < 2) throw Error('Two text models are required for a battle.')
  return {key, models}
}

export function liveMatch(model:Contender, options:Contender[]) {
  const catalog = catalogModels.find(c => c.id === model.id)
  return options.find(m => m.id === model.id || (catalog && simplify(m.id.split('/').pop() || '') === simplify(catalog.slug)
    && simplify(m.id.split('/')[0]) === simplify(catalog.provider)))
}

function userMessage(round:Round) {
  return {role:'user', content:[round.prompt,...(round.files??[]).map(f=>f.name+'\n'+f.text)].join('\n\n')}
}
export async function getBattleReply(key:string, model:Contender, rounds:Round[], current:Round, side:number):Promise<Reply> {
  const messages = rounds.filter(r => r.pair[side].id === model.id && r.replies[side].text)
    .flatMap(r => [userMessage(r), {role:'assistant', content:r.replies[side].text}])
  if(current.task==='Code') messages.unshift({role:'system',content:'Respond as a programming assistant. When asked to build a website or app, provide working code.'})
  if(current.mode==='agent') messages.unshift({role:'system',content:'Help complete the task by breaking it into practical steps and carrying out the parts you can in this conversation.'})
  try {
    const response = await fetch(endpoint + '/chat/completions', {
      method:'POST', headers:{Authorization:'Bearer ' + key, 'Content-Type':'application/json'},
      signal:AbortSignal.timeout(120000),
      body:JSON.stringify({model:model.id, messages:[...messages,userMessage(current)], max_tokens:2048,
        ...(current.task==='Web Search'?{plugins:[{id:'web'}]}:{})})
    })
    if (!response.ok) {
      if (response.status === 402) throw Error('Insufficient OpenRouter credits.')
      if (response.status === 429) throw Error('This model is busy. Try again shortly.')
      throw Error('OpenRouter could not return a reply (' + response.status + ').')
    }
    const body = await response.json()
    const text = body.choices?.[0]?.message?.content
    if (typeof text !== 'string' || !text.trim()) throw Error('The model returned an empty reply.')
    return {text}
  } catch (error) {
    return {text:'', error:error instanceof Error ? error.message : 'The model could not be reached.'}
  }
}
