import { notFound } from 'next/navigation'
import { TopicPage } from '../../views'
import { guides, topics } from '../../guides'

type Props = {params:Promise<{topic:string}>}

async function category({params}:Props) {
  const {topic} = await params
  const articles = guides.filter(g=>g.topic===topic)
  if(!articles.length) notFound()
  const [name,description] = topics[articles[0].topic]
  return {articles,name,description}
}

export async function generateMetadata(props:Props){
  const {name,description}=await category(props)
  return {title:name+' · Esquisse Help Center',description}
}

export default async function Category(props:Props){
  const {articles}=await category(props)
  return <TopicPage topic={articles[0].topic}/>
}
