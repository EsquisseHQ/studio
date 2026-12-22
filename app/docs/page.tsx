import { notFound } from 'next/navigation'
import { VideoIcon } from '../video/video-media'
import { DocCode, DocSearch } from './controls'
import { anchor, topics, topicUrl } from './topics'
import './docs.css'

const areas = [
  {label:'Documentation',id:'overview',icon:'book'},
  {label:'API reference',id:'reference',icon:'code'},
  {label:'Enterprise',id:'teams',icon:'people'},
] as const
type Props = {searchParams:Promise<{topic?:string}>}
export async function generateMetadata({searchParams}:Props) {
  const {topic='overview'} = await searchParams
  return {title:(topics.find(item => item.id === topic)?.title ?? 'Documentation') + ' · Esquisse Docs'}
}
export default async function DocsPage({searchParams}:Props) {
  const {topic='overview'} = await searchParams
  const current = topics.find(item => item.id === topic)
  if (!current) notFound()
  const siblings = topics.filter(item => item.area === current.area)
  const topicLinks = <nav aria-label="Topics">{Array.from(new Set(siblings.map(item => item.group))).map(group =>
    <div key={group}><h2>{group}</h2>{siblings.filter(item => item.group === group).map(item =>
      <a key={item.id} href={topicUrl(item)} aria-current={item === current ? 'page' : undefined}>
        {item.method && <small className={'ed-method ' + item.method}>{item.method}</small>}{item.title}</a>)}</div>)}</nav>
  return <div className="ed-docs"><header className="ed-header"><div className="ed-top">
    <a className="ed-brand" href="/docs"><img src="/esquisse-logo.png" alt=""/><strong>Esquisse</strong><span>Docs</span></a>
    <DocSearch/><a className="ed-studio" href="/more/api">Studio ↗</a><a className="ed-key" href="/more/api?view=keys">Get API key</a>
    </div><nav className="ed-tabs" aria-label="Documentation sections">{areas.map(area =>
      <a key={area.id} href={area.id === 'overview' ? '/docs' : '/docs?topic='+area.id} aria-current={current.area === area.label ? 'true' : undefined}>
        <VideoIcon name={area.icon}/>{area.label}</a>)}</nav></header>
    <div className="ed-layout"><aside className="ed-sidebar">{topicLinks}</aside><main className="ed-main">
      <details className="ed-mobile"><summary>Browse {current.area.toLowerCase()}</summary>{topicLinks}</details>
      <article><header className="ed-title"><small>{current.group}</small><h1>{current.title}</h1><p>{current.intro}</p></header>
        {current.sections.map(section => <section id={anchor(section.heading)} key={section.heading}>
          <h2>{section.heading}</h2>{section.text && <p>{section.text}</p>}
          {section.code && <DocCode code={section.code} language={section.language ?? 'Code'}/>}
          {section.table && <div className="ed-table"><table><thead><tr>{section.table.columns.map(col => <th scope="col" key={col}>{col}</th>)}</tr></thead>
            <tbody>{section.table.rows.map(([name,value]) => <tr key={name}><th scope="row">{name}</th><td>{value}</td></tr>)}</tbody></table></div>}
          {section.links && <div className="ed-related">{section.links.map(link => <a href={link.href} key={link.href}>
            <strong>{link.title} <span aria-hidden="true">→</span></strong><small>{link.detail}</small></a>)}</div>}
        </section>)}</article>
    </main><aside className="ed-outline"><nav aria-label="On this page"><h2>On this page</h2>{current.sections.map(section =>
      <a key={section.heading} href={'#'+anchor(section.heading)}>{section.heading}</a>)}</nav></aside></div>
  </div>
}
