import { findGuide, markdown } from '../../../../guides'
import { guideOrigin } from '../../../../origin'

export async function GET(request:Request,{params}:{params:Promise<{topic:string,slug:string}>}){
  const guide = findGuide(await params)
  if(!guide) return new Response('Guide not found',{status:404})
  return new Response(markdown(guide,guideOrigin(request)),{
    headers:{'Content-Type':'text/markdown; charset=utf-8'},
  })
}
