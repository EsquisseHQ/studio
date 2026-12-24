import { loadCatalog, localize, localUrl, requestedLanguage } from '../../localize'
import { guideUrl, type Topic } from '../../guides'
import { guideOrigin } from '../../origin'

export async function GET(request:Request) {
  const origin = guideOrigin(request)
  const language=requestedLanguage(request)
  const {t,articles:guides,categories:topics}=localize(language,await loadCatalog(language))
  const lines = ['# Esquisse '+t('Help Center'), '', '> '+t('Public studio guides in Markdown. No authentication required.')]
  for(const topic of Object.keys(topics) as Topic[]){
    lines.push('', '## '+topics[topic][0], '')
    for(const g of guides.filter(g=>g.topic===topic)){
      lines.push('- ['+g.title+']('+origin+localUrl(guideUrl(g)+'/markdown',language)+') — '+g.summary)
    }
  }
  return new Response(lines.join('\n')+'\n',{headers:{'Content-Language':language,'Content-Type':'text/plain; charset=utf-8'}})
}
