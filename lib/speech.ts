import { z } from 'zod'

import { modelIds, type SpeechModel, voiceById } from './speech-catalog'

export const speechSettings = z.object({
  model:z.enum(modelIds as [SpeechModel,...SpeechModel[]]),
  voiceIds:z.array(z.string().refine(id => !!voiceById(id))).max(3), speed:z.number().min(0.7).max(1.4),
  pitch:z.number().int().min(-6).max(6), volume:z.number().int().min(10).max(100),
  mood:z.number().int().min(-2).max(2), expression:z.number().int().min(0).max(10),
  format:z.enum(['wav','mp3']), sampleRate:z.union([z.literal(24000),z.literal(44100),z.literal(48000)])
})
export type SpeechSettings = z.infer<typeof speechSettings>
export const speechDefaults:SpeechSettings = {model:'seed-audio-1.0',voiceIds:[],speed:1,pitch:0,volume:100,mood:0,expression:5,format:'mp3',sampleRate:24000}
export const speechRequest = speechSettings.extend({script:z.string().trim().min(1).max(2000),notes:z.string().max(800), references:z.array(z.string().max(14000000).regex(/^data:(audio\/(mpeg|mp3|wav|x-wav|ogg)|image\/(png|jpeg|webp));base64,[A-Za-z0-9+/]+=*$/)).max(3),take:z.number().int().min(0).max(3)})
