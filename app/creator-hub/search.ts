import type { Hub } from './localize'
import { guides, topics } from './guides'

function normalize(text:string) {
  return text.toLowerCase().normalize('NFKC').normalize('NFD').replace(/(\p{Script=Latin})\p{M}+/gu,'$1').normalize('NFC').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
}

const stop=new Set('is it a the to how do can i my in for what where on of an with and or does you me de du le la les des ma mon mes ou un une sur est comment je l d'.split(' '))
const index=guides.map(guide=>({
  guide,
  title:normalize(guide.title),
  keywords:normalize(guide.keywords),
  topic:normalize(topics[guide.topic][0]),
  body:new Set(normalize([guide.summary,...guide.sections.flat()].join(' ')).split(' ')),
}))

export function search(query:string,hub?:Hub){
  if(!query.trim())return []
  const phrase=normalize(query)
  const words=[...new Set(phrase.split(' ').filter(word=>word&&!stop.has(word)))]
  if(!words.length)return []
  return index.map(({guide,title,keywords,topic,body})=>{
    const tokens=(' '+title+' '+keywords+' ')
    let score=title===phrase?100:title.includes(phrase)?15:keywords.includes(phrase)?9:0
    for(const word of words){
      if(tokens.includes(' '+word+' '))score+=8
      else if(tokens.includes(' '+word))score+=5
      else if(topic.includes(word))score+=3
      else if(body.has(word))score++
    }
    const local=hub?.bySlug.get(guide.slug)
    if(hub&&local&&local!==guide){
      const name=normalize(local.title)
      const summary=normalize(local.summary+' '+hub.categories[guide.topic][0])
      const body=normalize(local.sections.flat().join(' '))
      if(name===phrase)score+=100
      for(const word of words){
        if(name.includes(word))score+=10
        else if(summary.includes(word))score+=4
        else if(body.includes(word))score+=1
      }
    }
    return {guide:local??guide,score}
  }).filter(item=>item.score>0).sort((a,b)=>b.score-a.score).slice(0,6).map(item=>item.guide)
}
