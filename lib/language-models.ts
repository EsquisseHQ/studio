export const languageModels = [
  { id: 'gpt', name: 'GPT', provider: 'OpenAI' },
  { id: 'claude-opus', name: 'Claude Opus', provider: 'Anthropic' },
  { id: 'gemini', name: 'Gemini', provider: 'Google' }
] as const

export const discoveryViews = [
  ['benchmarks', 'Benchmarks'], ['rankings', 'Rankings'], ['providers', 'Providers']
] as const

export function playgroundUrl(id: string) {
  return '/models/playground?model=' + encodeURIComponent(id)
}
