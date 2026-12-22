import { z } from 'zod'

export const musicModels = ['ElevenLabs Music v2', 'MiniMax Music 2.6'] as const
export const musicDraft = z.object({
  model: z.enum(musicModels),
  prompt: z.string().max(2000),
  instrumental: z.boolean(),
  lyrics: z.string().max(3500),
  seconds: z.number().int().min(3).max(600)
})
export type MusicDraft = z.infer<typeof musicDraft>
export const defaultMusic: MusicDraft = {
  model:musicModels[0], prompt:'', instrumental:true, lyrics:'', seconds:30
}

export function musicInput(value:unknown) {
  const {model,prompt,seconds,instrumental,lyrics} = musicDraft.extend({
    mode:z.literal('music'),confirm:z.literal('fal'),prompt:z.string().trim().min(1).max(2000)
  }).refine(d=>d.model!==musicModels[1] || d.prompt.length>=10).parse(value)
  if (model===musicModels[1]) return {
    endpoint:'fal-ai/minimax-music/v2.6',
    input:{prompt,is_instrumental:instrumental,lyrics:instrumental?'':lyrics.trim(),lyrics_optimizer:!instrumental&&!lyrics.trim()}
  }
  return {
    endpoint:'elevenlabs/music/v2',
    input:{prompt:instrumental?prompt:prompt+'\nInclude lead vocals.',music_length_ms:seconds*1000,force_instrumental:instrumental}
  }
}
