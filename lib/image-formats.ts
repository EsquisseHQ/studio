import { isStudioImage, type StudioModelId, type CreationModelId } from './studio-image-models'
import { isFalModel, falModels, falDimensions } from './fal-models'

export const formats = ['Auto', '1:1', '16:9', '9:16', '4:3', '3:4', '5:4', '9:8', '4:5', '2:3', '3:2', '21:9','4:1','1:4','8:1','1:8'] as const
export type Format = typeof formats[number]
export type ImageModelId = CreationModelId | 'demo' | 'flux' | import('./fal-models').FalModelId | import('./nano-routes').NanoRoute
type Dimensions = readonly [width: number, height: number]
type FormatMap = Partial<Record<Format, Dimensions | 'reference'>>

const flux = {
  '1:1': [1024, 1024], '16:9': [1024, 576], '9:16': [576, 1024],
  '4:3': [1024, 768], '3:4': [768, 1024], '5:4': [1280, 1024],
  '9:8': [1152, 1024], '4:5': [1024, 1280]
} as const satisfies FormatMap

const nano = {
  ...flux, '9:8': undefined, Auto: 'reference', '2:3': [2, 3], '3:2': [3, 2], '21:9': [21, 9]
} as const

const imageFormats: Record<Exclude<ImageModelId, import('./fal-models').FalModelId | StudioModelId>, FormatMap> = {
  'muse-image-2.0': {
    Auto:'reference','1:1':[1024,1024],'16:9':[1024,576],'9:16':[576,1024],
    '4:3':[1024,768],'3:4':[768,1024],'3:2':[1024,683],'2:3':[683,1024],
    '4:5':[819,1024],'5:4':[1024,819],'21:9':[1024,439]
  },
  flux,
  'nano-getvibe': { '1:1': flux['1:1'], '16:9': flux['16:9'], '9:16': flux['9:16'], '4:3': flux['4:3'], '3:4': flux['3:4'] },
  'nano-google': nano, 'nano-rendergrid': nano,
  demo: { ...flux, '16:9': [1280, 720], '9:16': [720, 1280], Auto: 'reference' }
}

export function formatSize(model: ImageModelId, format: Format) {
  if (isFalModel(model)) {
    const banana = falModels[model].family === 'banana'
    if (format === 'Auto') return banana && model !== 'nano-banana' ? 'reference' : undefined
    if (format === '9:8' && banana) return undefined
    if (['4:1','1:4','8:1','1:8'].includes(format) && (!banana || model === 'nano-banana')) return undefined
    const size = falDimensions(format,'1K')
    return [size.width,size.height] as const
  }
  return imageFormats[isStudioImage(model)?'demo':model][format]
}
