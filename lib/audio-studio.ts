export const dubLanguages={
  English:'en',Chinese:'zh',French:'fr',Hindi:'hi',Italian:'it',Japanese:'ja',Korean:'ko',Portuguese:'pt',
  Russian:'ru',Turkish:'tr',Spanish:'es',German:'de',Arabic:'ar',Polish:'pl',Indonesian:'id',Filipino:'fil',Swedish:'sv',Finnish:'fi'
}
export const seedLanguages={
  Chinese:'zh',English:'en',Japanese:'ja',Korean:'ko',German:'de',French:'fr','Portuguese (Brazil)':'pt-BR',
  'Portuguese (Portugal)':'pt-PT','Spanish (Spain)':'es-ES','Spanish (Mexico)':'es-MX',Thai:'th',Indonesian:'id',Vietnamese:'vi',
  Malay:'ms',Filipino:'fil',Italian:'it',Russian:'ru',Dutch:'nl',Polish:'pl',Turkish:'tr',Swedish:'sv',Arabic:'ar',
  Finnish:'fi',Danish:'da',Norwegian:'no',Czech:'cs',Hungarian:'hu',Greek:'el',Romanian:'ro',Hindi:'hi'
}
export const mixes={
  mixed:['One track','Speech and SFX mixed together','One track'],
  separate:['Separate tracks for speech and SFX','Speech on one track, all SFX on another','Separate tracks'],
  effects:['Separate tracks for each effect','No speech, SFX in separate tracks','Each effect']
} as const
export type Mix=keyof typeof mixes
export type DubModel='ElevenLabs'|'Seed Audio 1.5'
export type Track={name:string;blob:Blob}
