'use client'

import { useEffect } from 'react'
import { AccountIcon } from '../account-icon'
import { CopyPage, HelpSearch, Popular } from './controls'
import { codeType, guideUrl, home, readTime, type Topic } from './guides'
import { useHub } from './hub-language'
import { localUrl } from './localize'

function usePageTitle(title:string){
  useEffect(()=>{document.title=title+' · Esquisse'},[title])
}

export function HelpCenter(){
  const {t,categories:topics,articles:guides}=useHub()
  usePageTitle(t('Help Center'))
  return <div className="hc-wrap">
    <section className="hc-hero">
      <h1 className="hc-metal">{t('How can we help?')}</h1>
      <HelpSearch/>
    </section>
    <Popular>
      {guides.slice(0,8).map(g=><a key={g.slug} className="hc-slide" href={guideUrl(g)}>
        <span>{topics[g.topic][0]}</span><h3>{g.title}</h3><p>{g.summary}</p>
      </a>)}
    </Popular>
    <section className="hc-browse">
      <h2 className="hc-metal">{t('Browse by topics')}</h2>
      <div className="hc-grid">
        {(Object.keys(topics) as Topic[]).map(id=>{
          const [name,description,icon] = topics[id]
          const count = guides.filter(g=>g.topic===id).length
          return <a key={id} href={home+'/'+id}>
            <AccountIcon name={icon}/><h3>{name}</h3><p>{description}</p>
            <small>{t('{n} articles').replace('{n}',String(count))}</small>
          </a>
        })}
      </div>
    </section>
  </div>
}

export function TopicPage({topic}:{topic:Topic}){
  const {t,categories,articles:all}=useHub()
  const articles=all.filter(g=>g.topic===topic)
  const [name,description]=categories[topic]
  usePageTitle(name)
  return <div className="hc-inner">
    <nav className="hc-crumb"><a href={home}>{t('Help Center')}</a> / {name}</nav>
    <h1 className="hc-metal">{name}</h1>
    <p>{description}</p>
    <div className="hc-list">{articles.map(g=><a key={g.slug} href={guideUrl(g)}>
      <h2>{g.title}</h2><p>{g.summary}</p>
    </a>)}</div>
    <h2 className="hc-metal">{t('Still looking for answers?')}</h2>
    <HelpSearch/>
  </div>
}

export function ArticlePage({slug}:{slug:string}){
  const {t,language,categories:topics,articles:guides,bySlug}=useHub()
  const guide=bySlug.get(slug)!
  usePageTitle(guide.title)
  const {topic,title,summary,sections,action} = guide
  const related = guides.filter(g=>g.topic===topic && g!==guide)
  return <article className="hc-inner hc-article">
    <nav className="hc-crumb"><a href={home}>{t('Help Center')}</a> / <a href={home+'/'+topic}>{topics[topic][0]}</a></nav>
    <header>
      <time dateTime="2026-12-24">{t('Updated {date}').replace('{date}',new Intl.DateTimeFormat(language,{dateStyle:'long',timeZone:'UTC'}).format(new Date('2026-12-24')))}</time>
      <h1 className="hc-metal">{title}</h1>
      <div className="hc-byline">
        <img src="/esquisse-logo.png" alt="" width="34" height="34"/>
        <div>Esquisse <small>{readTime(guide,t('{n} min read'))}</small></div>
        <CopyPage guide={guide}/>
      </div>
    </header>
    <aside><nav aria-label={t('Contents')}><strong>{t('Contents')}</strong>
      {sections.map(([heading],i)=><a key={i} href={'#section-'+i}>{heading}</a>)}
    </nav></aside>
    <p>{summary}</p>
    {sections.map(([heading,text,example],i)=><section key={i} id={'section-'+i}>
      <h2>{heading}</h2><p>{text}</p>
      {example && (codeType(example)
        ? <pre><code>{example}</code></pre>
        : <blockquote>{example}</blockquote>)}
    </section>)}
    <a className="hc-cta" href={action[1]===home+'/llms.txt'?localUrl(action[1],language):action[1]}>{action[0]} ↗</a>
    <h2 className="hc-related">{t('Related guides')}</h2>
    <div className="hc-list">
      {related.map(g=><a key={g.slug} href={guideUrl(g)}>{g.title}</a>)}
      <a href={home}>{t('Browse all topics')}</a>
    </div>
  </article>
}

export function HubPage({page}:{page:{title:string;description:string;links:{title:string;description:string;href:string}[]}}){
  const {t,articles}=useHub()
  usePageTitle(t(page.title))
  return <div className="hc-inner">
    <h1 className="hc-metal">{t(page.title)}</h1><p>{t(page.description)}</p>
    <div className="hc-list">
      {page.links.map(link=>{
        const article=articles.find(g=>guideUrl(g)===link.href)
        return <a key={link.href} href={link.href}><h2>{article?.title??t(link.title)}</h2>
          <p>{article?.summary??t(link.description)}</p></a>
      })}
      <a href={home}>{t('Explore the Help Center')}</a>
    </div>
  </div>
}
