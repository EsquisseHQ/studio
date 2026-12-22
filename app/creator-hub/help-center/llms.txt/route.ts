import { guides, guideUrl, topics, type Topic } from '../../guides'
import { guideOrigin } from '../../origin'

export function GET(request:Request) {
  const origin = guideOrigin(request)
  const lines = ['# Esquisse Help Center', '', '> Public studio guides in Markdown. No authentication required.']
  for(const topic of Object.keys(topics) as Topic[]){
    lines.push('', '## '+topics[topic][0], '')
    for(const g of guides.filter(g=>g.topic===topic)){
      lines.push('- ['+g.title+']('+origin+guideUrl(g)+'/markdown) — '+g.summary)
    }
  }
  return new Response(lines.join('\n')+'\n',{headers:{'Content-Type':'text/plain; charset=utf-8'}})
}
