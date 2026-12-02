export const speechModels = {
  'seed-audio-1.5': {name:'Seed Audio 1.5', family:'Seed', detail:'Layer voices, music and ambience', endpoint:'bytedance/seed-audio-1.5/text-to-audio'},
  'seed-audio-1.0': {name:'Seed Audio 1.0', family:'Seed', detail:'Direct a scene with voices and references', endpoint:'bytedance/seed-audio-1.0'},
  'eleven-v4': {name:'ElevenLabs v4', family:'ElevenLabs', detail:'Expressive narration with audio tags', endpoint:'elevenlabs/tts/eleven-v4'},
  'eleven-v4-turbo': {name:'ElevenLabs v4 Turbo', family:'ElevenLabs', detail:'Fast, expressive narration', endpoint:'elevenlabs/tts/eleven-v4-turbo'},
  'eleven-v3': {name:'ElevenLabs v3', family:'ElevenLabs', detail:'Guide emotion and delivery with inline tags', endpoint:'fal-ai/elevenlabs/tts/eleven-v3'},
  'qwen-tts': {name:'Qwen Audio 3.0 TTS', family:'Qwen', detail:'Shape a voice with style instructions', endpoint:'fal-ai/qwen-3-tts/text-to-speech/1.7b'},
  'minimax-hd': {name:'MiniMax Speech 2.8 HD', family:'MiniMax', detail:'High-definition single-speaker narration', endpoint:'fal-ai/minimax/speech-2.8-hd'},
  'seed-speech': {name:'Seed Speech', family:'ByteDance', detail:'Multilingual text to speech', endpoint:'fal-ai/bytedance/seed-speech/tts/v2'}
} as const
export type SpeechModel = keyof typeof speechModels
export const modelIds = Object.keys(speechModels) as SpeechModel[]

// Public, playable previews published in the ElevenLabs voice catalog.
export const cast = [
  {"id":"CwhRBWXzGAHq8TQ4Fs17","name":"Roger","detail":"Laid-Back, Casual, Resonant","gender":"male","preview":"https://storage.googleapis.com/eleven-public-prod/premade/voices/CwhRBWXzGAHq8TQ4Fs17/58ee3ff5-f6f2-4628-93b8-e38eb31806b0.mp3"},
  {"id":"EXAVITQu4vr4xnSDxMaL","name":"Sarah","detail":"Mature, Reassuring, Confident","gender":"female","preview":"https://storage.googleapis.com/eleven-public-prod/premade/voices/EXAVITQu4vr4xnSDxMaL/01a3e33c-6e99-4ee7-8543-ff2216a32186.mp3"},
  {"id":"N2lVS1w4EtoT3dr4eOWO","name":"Callum","detail":"Husky Trickster","gender":"male","preview":"https://storage.googleapis.com/eleven-public-prod/premade/voices/N2lVS1w4EtoT3dr4eOWO/ac833bd8-ffda-4938-9ebc-b0f99ca25481.mp3"},
  {"id":"SAz9YHcvj6GT2YYXdXww","name":"River","detail":"Relaxed, Neutral, Informative","gender":"neutral","preview":"https://storage.googleapis.com/eleven-public-prod/premade/voices/SAz9YHcvj6GT2YYXdXww/e6c95f0b-2227-491a-b3d7-2249240decb7.mp3"},
  {"id":"SOYHLrjzK2X1ezoPC6cr","name":"Harry","detail":"Fierce Warrior","gender":"male","preview":"https://storage.googleapis.com/eleven-public-prod/premade/voices/SOYHLrjzK2X1ezoPC6cr/86d178f6-f4b6-4e0e-85be-3de19f490794.mp3"},
  {"id":"TX3LPaxmHKxFdv7VOQHJ","name":"Liam","detail":"Energetic, Social Media Creator","gender":"male","preview":"https://storage.googleapis.com/eleven-public-prod/premade/voices/TX3LPaxmHKxFdv7VOQHJ/63148076-6363-42db-aea8-31424308b92c.mp3"},
  {"id":"Xb7hH8MSUJpSbSDYk0k2","name":"Alice","detail":"Clear, Engaging Educator","gender":"female","preview":"https://storage.googleapis.com/eleven-public-prod/premade/voices/Xb7hH8MSUJpSbSDYk0k2/d10f7534-11f6-41fe-a012-2de1e482d336.mp3"},
  {"id":"XrExE9yKIg1WjnnlVkGX","name":"Matilda","detail":"Knowledgable, Professional","gender":"female","preview":"https://storage.googleapis.com/eleven-public-prod/premade/voices/XrExE9yKIg1WjnnlVkGX/b930e18d-6b4d-466e-bab2-0ae97c6d8535.mp3"},
  {"id":"bIHbv24MWmeRgasZH58o","name":"Will","detail":"Relaxed Optimist","gender":"male","preview":"https://storage.googleapis.com/eleven-public-prod/premade/voices/bIHbv24MWmeRgasZH58o/8caf8f3d-ad29-4980-af41-53f20c72d7a4.mp3"},
  {"id":"cgSgspJ2msm6clMCkdW9","name":"Jessica","detail":"Playful, Bright, Warm","gender":"female","preview":"https://storage.googleapis.com/eleven-public-prod/premade/voices/cgSgspJ2msm6clMCkdW9/56a97bf8-b69b-448f-846c-c3a11683d45a.mp3"},
  {"id":"cjVigY5qzO86Huf0OWal","name":"Eric","detail":"Smooth, Trustworthy","gender":"male","preview":"https://storage.googleapis.com/eleven-public-prod/premade/voices/cjVigY5qzO86Huf0OWal/d098fda0-6456-4030-b3d8-63aa048c9070.mp3"},
  {"id":"hpp4J3VqNfWAUOO0d1Us","name":"Bella","detail":"Professional, Bright, Warm","gender":"female","preview":"https://storage.googleapis.com/eleven-public-prod/premade/voices/hpp4J3VqNfWAUOO0d1Us/dab0f5ba-3aa4-48a8-9fad-f138fea1126d.mp3"},
  {"id":"iP95p4xoKVk53GoZ742B","name":"Chris","detail":"Charming, Down-to-Earth","gender":"male","preview":"https://storage.googleapis.com/eleven-public-prod/premade/voices/iP95p4xoKVk53GoZ742B/3f4bde72-cc48-40dd-829f-57fbf906f4d7.mp3"},
  {"id":"pFZP5JQG7iQjIQuC4Bku","name":"Lily","detail":"Velvety Actress","gender":"female","preview":"https://storage.googleapis.com/eleven-public-prod/premade/voices/pFZP5JQG7iQjIQuC4Bku/89b68b35-b3dd-4348-a84a-a3c13a3c2b30.mp3"}
]
export const voiceById = (id:string) => cast.find(voice => voice.id===id)
