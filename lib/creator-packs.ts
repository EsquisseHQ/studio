export type PackItem={shot:string;prompt:string}
export const kinds=['image','video','audio','agent','guide','link'] as const
export type Resource={kind:typeof kinds[number];title:string;body:string;track?:'glass'|'pulse'|'tide'}
export type Visibility='public'|'unlisted'|'private'
export type CreatorPack={remixable?:boolean;source?:{author:string;title:string};resources?:Resource[];cover?:string;id:string;title:string;description:string;author:string;items:PackItem[]}
export type PackView={pack:CreatorPack;saved:boolean;mine:boolean;shared:boolean;imports?:number;referrals?:number;favorite?:boolean;following?:boolean;visibility?:Visibility;affiliate?:boolean;activity?:number}
export function packPath(id:string){return id==='lumen'?'/r/lumen':'/packs/'+id}

export const featuredPack:CreatorPack={
  id:'lumen',author:'lumen',title:'After Hours',
  description:'A night in four shots. Start with a flash portrait, catch the light on polished metal and follow a white coupe out to the water.',
  items:[
    {shot:'portrait',prompt:'An editorial portrait in profile against a tangerine backdrop. Direct flash catches the edge of a silver earring. Keep the shadows crisp, with fine grain in the highlights.'},
    {shot:'chrome',prompt:'A floating ribbon of liquid chrome on a plum background, reflecting a narrow strip of amber light. Sculptural curves, deep shadows, macro lens.'},
    {shot:'coupe',prompt:'Track a white coupe through a tunnel from a low rear three-quarter angle. Hold the car in focus as amber lights streak past. Keep the camera close to the road.'},
    {shot:'wave',prompt:'Pull back from a rolling teal wave at water level. Silver foam catches the last light of dusk. A smooth, continuous glide, just above the surface.'}
  ]
}
