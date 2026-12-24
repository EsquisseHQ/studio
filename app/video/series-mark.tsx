import type { VideoModel } from './video-models'

export function SeriesMark({series}: {series:VideoModel['series']}) {
  const creator = series === 'Seedance' ? 'bytedance' : series === 'Gemini Omni Flash' ? 'google' : null
  const paths = {MAGI:'M6 4h12v4l-5 4 5 4v4H6v-4l5-4-5-4z',
    Kling:'m6 11 5-5a4 4 0 0 1 6 6l-5 5 M18 13l-5 5a4 4 0 0 1-6-6l5-5',
    Wan:'m2 8 4 9 4-9 4 9 6-12'}
  return <span className="vc-series-mark" aria-hidden="true">{creator ?
    <i style={{maskImage:'url(/model-creators/'+creator+'.svg)'}}/> :
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
      <path d={paths[series as keyof typeof paths]}/></svg>}</span>
}
