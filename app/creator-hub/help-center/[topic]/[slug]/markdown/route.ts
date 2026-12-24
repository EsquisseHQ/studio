import { requestedLanguage, loadCatalog, localize } from '../../../../localize'
import { findGuide, markdown } from '../../../../guides'
import { guideOrigin } from '../../../../origin'

export async function GET(request:Request,{params}:{params:Promise<{topic:string,slug:string}>}){
  const guide = findGuide(await params)
  if(!guide) return new Response('Guide not found',{status:404})
  const language=requestedLanguage(request)
  const {bySlug,t}=localize(language,await loadCatalog(language))
  return new Response(markdown(bySlug.get(guide.slug)!,guideOrigin(request),language,t('Source')),{
    headers:{'Content-Language':language,'Content-Type':'text/markdown; charset=utf-8'},
  })
}
