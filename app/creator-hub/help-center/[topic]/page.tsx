import { notFound } from 'next/navigation'
import { HelpSearch } from '../../controls'
import { guides, guideUrl, home, topics } from '../../guides'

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
  const {articles,name,description}=await category(props)
  return <div className="hc-inner">
    <nav className="hc-crumb"><a href={home}>Help Center</a> / {name}</nav>
    <h1 className="hc-metal">{name}</h1>
    <p>{description}</p>
    <div className="hc-list">{articles.map(g=><a key={g.slug} href={guideUrl(g)}>
      <h2>{g.title}</h2><p>{g.summary}</p>
    </a>)}</div>
    <h2 className="hc-metal">Still looking for answers?</h2>
    <HelpSearch/>
  </div>
}
