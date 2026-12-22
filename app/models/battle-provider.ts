
import { catalogModels } from '../../lib/language-models'
import { reasoningFor, type Effort } from '../../lib/reasoning'
import type { BattleTask, ChatMode } from './battle-toolbar'

type RouterModel = {
  id:string; name:string; architecture?:{input_modalities?:string[]; output_modalities?:string[]}
  pricing?:{prompt?:string;completion?:string;input_cache_read?:string}
  supported_parameters?:string[]
}
export type Contender = {
  id:string;name:string;icon?:string;provider?:string;catalogId?:string;reasoning?:boolean
  rates?:{input:number|null;output:number|null;cacheRead:number|null}
}
export type Connection = { key: string; models: Contender[] }
export type Reply = { text: string; error?: string; pending?: boolean }
export type Round = {
  id: string; prompt: string; pair: Contender[]; replies: Reply[]; vote?: string; mode?: ChatMode
  files?: BattleFile[]; task?: BattleTask; effort?: Effort
}
export type BattleFile = {name:string; text:string}
export type BattleState = { pair: Contender[]; rounds: Round[]; task?:BattleTask; files?:BattleFile[]; mode?:ChatMode; effort?:Effort }

export const catalogPair = [catalogModels[1], catalogModels[2]]
const endpoint = 'https://openrouter.ai/api/v1'
const simplify = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '')

function perMillion(value?:string) {
  const cost=Number(value)
  return value!=null&&String(value).trim()&&Number.isFinite(cost)&&cost>=0?cost*1_000_000:null
}

export function battleLevels(pair:Contender[]){
  if(pair.some(model=>model.reasoning===false))return []
  const [a,b]=pair.map(m=>m.catalogId??m.id)
  return reasoningFor(a,b)?.levels??[]
}

export async function connectBattle(key: string): Promise<Connection> {
  const connection=await connectTextModels(key)
  if(connection.models.length<2)throw Error('Two text models are required for a battle.')
  return connection
}

export async function connectTextModels(key:string):Promise<Connection>{
  const headers = {Authorization: 'Bearer ' + key}
  const signal = AbortSignal.timeout(15000)
  const [identity, list] = await Promise.all([
    fetch(endpoint + '/key', {headers, signal, cache:'no-store'}),
    fetch(endpoint + '/models', {signal})
  ])
  if (!identity.ok) throw Error(identity.status === 401 ? 'Check your OpenRouter key and try again.' : 'OpenRouter could not verify this key.')
  if (!list.ok) throw Error('The model catalog could not be loaded.')
  const {data} = await list.json() as {data:RouterModel[]}
  const models = data.filter(m => m.architecture?.input_modalities?.includes('text') && m.architecture.output_modalities?.includes('text') && !m.id.startsWith('openrouter/'))
    .map(m => {
      const [vendor,slug]=m.id.split('/')
      const aliases:Record<string,string>={moonshotai:'Kimi','x-ai':'SpaceXAI',qwen:'Alibaba',mistralai:'Mistral','meta-llama':'Meta'}
      const provider=aliases[vendor]??vendor
      const known=catalogModels.filter(c=>simplify(c.provider)===simplify(provider))
      const match=known.find(c=>simplify(c.slug)===simplify(slug??''))
      const {prompt,completion,input_cache_read}=m.pricing??{}
      return {id:m.id,name:m.name.replace(/^[^:]+:\s*/, ''),icon:known[0]?.icon,provider:known[0]?.provider??vendor,
        catalogId:match?.id,reasoning:m.supported_parameters?.includes('reasoning')??false,
        rates:{input:perMillion(prompt),output:perMillion(completion),cacheRead:perMillion(input_cache_read)}}
    })
  if (!models.length) throw Error('No text models are available.')
  return {key, models}
}

export function liveMatch(model:Contender, options:Contender[]) {
  const catalog = catalogModels.find(c => c.id === model.id)
  return options.find(m => m.id === model.id || m.catalogId===model.id || (catalog && simplify(m.id.split('/').pop() || '') === simplify(catalog.slug)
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
  return requestText(key,model,[...messages,userMessage(current)],current.task==='Web Search',current.effort)
}

export async function requestText(key:string,model:Contender,messages:{role:string;content:string}[],web=false,effort?:Effort):Promise<Reply>{
  try {
    const level=effort==='Off'?'none':effort==='Extra high'?'xhigh':effort?.toLowerCase()
    const response = await fetch(endpoint + '/chat/completions', {
      method:'POST', headers:{Authorization:'Bearer ' + key, 'Content-Type':'application/json'},
      signal:AbortSignal.timeout(120000),
      body:JSON.stringify({model:model.id, messages, max_tokens:2048,
        ...(effort?{reasoning:effort==='On'?{enabled:true}:{effort:level}}:{}),
        ...(web?{plugins:[{id:'web'}]}:{})})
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
