type Series = 'Seedance' | 'MAGI' | 'Kling' | 'Gemini Omni Flash' | 'Wan'

export type VideoModel = {
  name: string
  series: Series
  qualities: readonly string[]
  seconds?: readonly [number, number]
  ratios?: readonly string[]
}

// Draft controls mirror the studio selector. Edit durations follow the source clip.
export const videoModels: VideoModel[] = [
  {name:'Happy Wan', series:'Wan', qualities:['480p','720p','1080p'], seconds:[5,45], ratios:['Auto','21:9','16:9','4:3','1:1','3:4','9:16']},
  {name:'Seedance 2.5', series:'Seedance', qualities:['480p','720p','1080p','4K'], seconds:[4,30]},
  {name:'Seedance 2.5 Flash', series:'Seedance', qualities:['480p','720p'], seconds:[4,30]},
  {name:'Seedance 2.5 Draft', series:'Seedance', qualities:['480p'], seconds:[4,30]},
  {name:'MAGI-2', series:'MAGI', qualities:['720p','1080p'], seconds:[4,30], ratios:['16:9','21:9','4:3','1:1','3:4','9:16']},
  {name:'Kling 4.0', series:'Kling', qualities:['720p','1080p','4K'], seconds:[3,30]},
  {name:'Kling 4.0 Flash', series:'Kling', qualities:['720p'], seconds:[3,20]},
  {name:'Gemini Omni Flash 1.2', series:'Gemini Omni Flash', qualities:['720p','1080p','4K'], seconds:[3,15]},
  {name:'Wan 3.0 Prime', series:'Wan', qualities:['480p','720p','1080p'], seconds:[2,30]},
  {name:'Seedance 2.5 Edit', series:'Seedance', qualities:['480p','720p']},
  {name:'Seedance 2.5 Flash Edit', series:'Seedance', qualities:['Source quality']},
  {name:'Gemini Omni Flash 1.2 Edit', series:'Gemini Omni Flash', qualities:['Source quality']},
]

export const videoSeries = Array.from(new Set(videoModels.map(model => model.series)))
export const defaultRatios = ['16:9','1:1','9:16']
