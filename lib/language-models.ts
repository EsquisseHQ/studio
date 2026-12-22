export const languageModels = [
  { id: 'gpt', name: 'GPT', provider: 'OpenAI' },
  { id: 'claude-opus', name: 'Claude Opus', provider: 'Anthropic' },
  { id: 'gemini', name: 'Gemini', provider: 'Google' }
] as const

export const discoveryViews = [
  ['benchmarks', 'Benchmarks'], ['rankings', 'Rankings'], ['providers', 'Providers']
] as const

// Historical token rates used for Pricing and Playground. Benchmark data lives in aa-benchmarks.json.
export const benchmarkRelease = { version: '5.0.2', date: '2026-12-02' }
const providerIcons = {
  'Alibaba': 'alibaba.svg',
  'Amazon': 'amazon.svg',
  'Anthropic': 'claude-color.svg',
  'Baidu': 'baidu.svg',
  'DeepSeek': 'deepseek.svg',
  'Google': 'gemini-color.svg',
  'Institute of Foundation Models': 'ifm.svg',
  'Kimi': 'kimi.jpg',
  'Meta': 'meta.svg',
  'Mistral': 'mistral.svg',
  'NVIDIA': 'nvidia.svg',
  'OpenAI': 'openai.svg',
  'Reflection': 'reflection.svg',
  'SpaceXAI': 'spacexai.svg',
  'StepFun': 'stepfun.svg',
  'Tencent': 'tencent-hy.svg',
  'Thinking Machines': 'thinking-machines.svg',
  'Xiaomi': 'xiaomi.svg',
} as const

// Each linked Artificial Analysis model page quotes input, output and cache-hit USD per million tokens.
const snapshot = [
  { slug: 'claude-fable-5-2', name: 'Claude Fable 5.2', provider: 'Anthropic', effort: 'Max', input: 8, output: 40, cacheRead: 0.2 },
  { slug: 'gpt-6-2-astra', name: 'GPT-6.2 Astra', provider: 'OpenAI', effort: 'Max', input: 8, output: 40, cacheRead: 0.4 },
  { slug: 'gemini-4-neon', name: 'Gemini 4 Neon', provider: 'Google', effort: 'Xhigh', input: 3, output: 15, cacheRead: 0.15 },
  { slug: 'gemini-4-carbon', name: 'Gemini 4 Carbon', provider: 'Google', effort: 'High', input: 4, output: 20, cacheRead: 0.2 },
  { slug: 'claude-opus-5-5', name: 'Claude Opus 5.5', provider: 'Anthropic', effort: 'Max', input: 4, output: 20, cacheRead: 0.2 },
  { slug: 'gpt-6-2-sol', name: 'GPT-6.2 Sol', provider: 'OpenAI', effort: 'Max', input: 2, output: 10, cacheRead: 0.1 },
  { slug: 'claude-sonnet-5-5', name: 'Claude Sonnet 5.5', provider: 'Anthropic', effort: 'Max', input: 2, output: 10, cacheRead: 0.1 },
  { slug: 'gemini-4-hydrogen', name: 'Gemini 4 Hydrogen', provider: 'Google', effort: 'Xhigh', input: 1.5, output: 7.5, cacheRead: 0.075 },
  { slug: 'gpt-6-1-terra', name: 'GPT-6.1 Terra', provider: 'OpenAI', effort: 'Max', input: 1, output: 5, cacheRead: 0.05 },
  { slug: 'muse-wonder-full', name: 'Muse Wonder Full', provider: 'Meta', effort: 'Max', input: null, output: null, cacheRead: null },
  { slug: 'kimi-k3-1-pro', name: 'Kimi K3.1 Pro', provider: 'Kimi', effort: 'Max', input: 2, output: 10, cacheRead: 0.2 },
  { slug: 'muse-wonder', name: 'Muse Wonder', provider: 'Meta', effort: 'Max', input: 4, output: 20, cacheRead: 0.2 },
  { slug: 'qwen4-max', name: 'Qwen4 Max', provider: 'Alibaba', effort: 'Xhigh', input: 1.5, output: 4.5, cacheRead: 0.075 },
  { slug: 'step-5', name: 'Step 5', provider: 'StepFun', effort: '', input: 1, output: 2.7, cacheRead: 0.1 },
  { slug: 'amazon-ergo', name: 'Amazon Ergo', provider: 'Amazon', effort: '', input: 1, output: 3, cacheRead: 0.03 },
  { slug: 'claude-haiku-5-5', name: 'Claude Haiku 5.5', provider: 'Anthropic', effort: 'Max', input: 0.1, output: 0.5, cacheRead: 0.01 },
  { slug: 'muse-ember', name: 'Muse Ember', provider: 'Meta', effort: 'Max', input: 0.1, output: 0.5, cacheRead: 0.004 },
  { slug: 'grok-4-7', name: 'Grok 4.7', provider: 'SpaceXAI', effort: 'Xhigh', input: 2, output: 6, cacheRead: 0.5 },
  { slug: 'tencent-hy4', name: 'Tencent Hy4', provider: 'Tencent', effort: '', input: 0.834, output: 2.501, cacheRead: 0.042 },
  { slug: 'deepseek-v4-1-flash-1017', name: 'DeepSeek V4.1 Flash 1017', provider: 'DeepSeek', effort: 'Max', input: 0.3, output: 1.2, cacheRead: 0.006 },
  { slug: 'ernie-5-5-flash', name: 'ERNIE 5.5 Flash Preview', provider: 'Baidu', effort: 'High', input: 0.28, output: 1.13, cacheRead: 0.028 },
  { slug: 'inkling-2-small', name: 'Inkling 2 Small', provider: 'Thinking Machines', effort: '', input: 0.3, output: 1, cacheRead: 0.03 },
  { slug: 'mimo-v2-6-pro', name: 'MiMo-V2.6-Pro', provider: 'Xiaomi', effort: '', input: 0.435, output: 0.87, cacheRead: 0.0036 },
  { slug: 'gpt-6-luna', name: 'GPT-6 Luna', provider: 'OpenAI', effort: 'Max', input: 0.1, output: 0.5, cacheRead: 0.01 },
  { slug: 'mistral-large-4', name: 'Mistral Large 4', provider: 'Mistral', effort: 'High', input: 0.7, output: 2.1, cacheRead: 0.07 },
  { slug: 'qwen3-8-27b', name: 'Qwen3.8 27B', provider: 'Alibaba', effort: 'Xhigh', input: 0.5, output: 3, cacheRead: 0.1 },
  { slug: 'k2-horizon-375b-a23b', name: 'K2 Horizon 375B A23B', provider: 'Institute of Foundation Models', effort: 'High', input: 0, output: 0, cacheRead: null },
  { slug: 'reflection-beam', name: 'Beam 1.0', provider: 'Reflection', effort: '', input: 0.4, output: 1.2, cacheRead: 0.04 },
  { slug: 'nemotron-3-5-super-vl', name: 'Nemotron 3.5 Super VL', provider: 'NVIDIA', effort: 'High', input: 0.15, output: 0.5, cacheRead: 0.04 },
] as const

export const catalogModels = snapshot.map(model => ({
  ...model,
  id: [model.slug, model.effort.toLowerCase()].filter(Boolean).join('-'),
  icon: providerIcons[model.provider],
  source: 'https://artificialanalysis.ai/models/' + model.slug
}))

export function playgroundUrl(id: string, compare?: string) {
  const params = new URLSearchParams({model: id})
  if (compare && compare !== id) params.set('compare', compare)
  return '/models/playground?' + params
}
