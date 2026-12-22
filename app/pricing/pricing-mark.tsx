import type { PriceRow } from '../../lib/price-comparison'
import { ModelMark as ImageMark } from '../image/model-mark'
import { ModelMark as SpeechMark } from '../audio/speech-pickers'
import { SeriesMark } from '../video/video-model-picker'

export function PricingMark({mark}:{mark:PriceRow['mark']}) {
  if ('image' in mark) return <ImageMark id={mark.image}/>
  if ('series' in mark) return <SeriesMark series={mark.series}/>
  if ('speech' in mark) return <SpeechMark model={mark.speech}/>
  return <img src={mark.src} width="20" height="20" alt=""/>
}
