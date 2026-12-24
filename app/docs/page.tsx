import { Label } from '../i18n'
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
    <div key={group}><h2><Label text={group}/></h2>{siblings.filter(item => item.group === group).map(item =>
      <a key={item.id} href={topicUrl(item)} aria-current={item === current ? 'page' : undefined}>
        {item.method && <small className={'ed-method ' + item.method}>{item.method}</small>}<Label text={item.title}/></a>)}</div>)}</nav>
  return <div className="ed-docs"><header className="ed-header"><div className="ed-top">
    <a className="ed-brand" href="/docs"><img src="/esquisse-logo.png" alt=""/><strong>Esquisse</strong><span><Label text="Docs"/></span></a>
    <DocSearch/><a className="ed-studio" href="/more/api"><Label text="Studio ↗"/></a><a className="ed-key" href="/more/api?view=keys"><Label text="Get API key"/></a>
    </div><nav className="ed-tabs" aria-label="Documentation sections">{areas.map(area =>
      <a key={area.id} href={area.id === 'overview' ? '/docs' : '/docs?topic='+area.id} aria-current={current.area === area.label ? 'true' : undefined}>
        <VideoIcon name={area.icon}/><Label text={area.label}/></a>)}</nav></header>
    <div className="ed-layout"><aside className="ed-sidebar">{topicLinks}</aside><main className="ed-main">
      <details className="ed-mobile"><summary><Label text="Browse"/> <Label text={current.area.toLowerCase()}/></summary>{topicLinks}</details>
      <article><header className="ed-title"><small><Label text={current.group}/></small><h1><Label text={current.title}/></h1><p><Label text={current.intro}/></p></header>
        {current.sections.map(section => <section id={anchor(section.heading)} key={section.heading}>
          <h2><Label text={section.heading}/></h2>{section.text && <p><Label text={section.text}/></p>}
          {section.code && <DocCode code={section.code} language={section.language ?? 'Code'}/>}
          {section.table && <div className="ed-table"><table><thead><tr>{section.table.columns.map(col => <th scope="col" key={col}><Label text={col}/></th>)}</tr></thead>
            <tbody>{section.table.rows.map(([name,value]) => <tr key={name}><th scope="row">{current.id==='teams'?<Label text={name}/>:name}</th><td><Label text={value}/></td></tr>)}</tbody></table></div>}
          {section.links && <div className="ed-related">{section.links.map(link => <a href={link.href} key={link.href}>
            <strong><Label text={link.title}/> <span aria-hidden="true">→</span></strong><small><Label text={link.detail}/></small></a>)}</div>}
        </section>)}</article>
    </main><aside className="ed-outline"><nav aria-label="On this page"><h2><Label text="On this page"/></h2>{current.sections.map(section =>
      <a key={section.heading} href={'#'+anchor(section.heading)}><Label text={section.heading}/></a>)}</nav></aside></div>
  </div>
}
