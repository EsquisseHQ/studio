import { notFound } from 'next/navigation'
import { CopyPage } from '../../../controls'
import { findGuide, guides, guideUrl, home, topics } from '../../../guides'

type Props = {params:Promise<{topic:string,slug:string}>}

export async function generateMetadata({params}:Props){
  const guide = findGuide(await params)
  if(!guide) notFound()
  return {title:guide.title+' · Esquisse Help Center',description:guide.summary,
    alternates:{types:{'text/markdown':guideUrl(guide)+'/markdown'}}}
}

export default async function Article({params}:Props){
  const guide = findGuide(await params)
  if(!guide) notFound()
  const {topic,title,summary,sections,action} = guide
  const related = guides.filter(g=>g.topic===topic && g!==guide)
  return <article className="hc-inner hc-article">
    <nav className="hc-crumb"><a href={home}>Help Center</a> / <a href={home+'/'+topic}>{topics[topic][0]}</a></nav>
    <header>
      <time dateTime="2026-12-13">Updated December 13, 2026</time>
      <h1 className="hc-metal">{title}</h1>
      <div className="hc-byline">
        <img src="/esquisse-logo.png" alt="" width="34" height="34"/>
        <div>Esquisse <small>1 min read</small></div>
        <CopyPage guide={guide}/>
      </div>
    </header>
    <aside><nav aria-label="Contents"><strong>Contents</strong>
      {sections.map(([heading],i)=><a key={heading} href={'#section-'+i}>{heading}</a>)}
    </nav></aside>
    <p>{summary}</p>
    {sections.map(([heading,text],i)=><section key={heading} id={'section-'+i}>
      <h2>{heading}</h2><p>{text}</p>
    </section>)}
    <a className="hc-cta" href={action[1]}>{action[0]} ↗</a>
    <div className="hc-list">
      {related.map(g=><a key={g.slug} href={guideUrl(g)}>{g.title}</a>)}
      <a href={home}>Browse all topics</a>
    </div>
  </article>
}
