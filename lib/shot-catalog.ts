import { studies } from './catalog'
import type { LibraryAsset } from '../app/assets/library-data'

export type Shot={id:string;name:string;image?:string;video?:string;ratio:string;source:string;studio?:string;credits?:string;asset?:LibraryAsset;seconds?:number;sound?:boolean}
function still(id:string,name:string,image:string,ratio='1/1'):Shot {
  return {id,name,image,ratio,source:'Esquisse'}
}
function clip(id:string,name:string,ratio:string,folder='motion'):Shot {
  const base='/'+folder+'/'+id
  const durations:Record<string,number>={groove:4,'floating-fall':12,'eyes-in':7,'studio-slide':8,'wild-ride':10,clones:7}
  return {id,name,ratio,seconds:durations[id]??6,sound:['eyes-in','floating-fall','wild-ride'].includes(id),image:base+'.webp',video:base+'.mp4',source:folder==='motion'?'Pexels':'Higgsfield',credits:'/'+folder+'/credits.md'}
}
const [turn,point,water]:Shot[]=studies.video.map(s=>({
  id:s.id,name:s.name,seconds:4,sound:false,image:'/studies/'+s.art+'.webp',video:'/media/'+s.id+'.mp4',ratio:'16/9',source:'Esquisse',studio:'/video?study='+s.id
}))
export const samples:Shot[]=[
  still('portrait','Portrait study','/studies/portrait.webp'),turn,clip('glide','Skateboard glide','9/16'),
  still('iris','Iris','/studies/iris.webp'),clip('groove','Studio groove','16/9'),clip('floating-fall','Floating fall','9/16','effects'),
  still('chrome','Liquid chrome','/studies/chrome.webp'),water,clip('party','House party','9/16'),
  clip('band','Crowd sway','16/9'),still('atelier','Atelier','/atelier.webp'),clip('eyes-in','Eyes in','9/16','effects'),
  clip('paws','Playful paws','16/9'),point,clip('wild-ride','Wild ride','9/16','effects'),
  clip('solo','Acoustic solo','9/16'),clip('strum','Stage lights','16/9'),clip('clones','Clones','3/4','effects'),
  clip('training','Football practice','16/9'),clip('shuffle','Living room shuffle','16/9'),clip('studio-slide','Studio slide','4/3','effects')
]
