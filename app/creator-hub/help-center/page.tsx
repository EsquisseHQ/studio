import { AccountIcon } from '../../account-icon'
import { HelpSearch, Popular } from '../controls'
import { type Topic, guides, guideUrl, home, topics } from '../guides'

export const metadata = { title:'Help Center · Esquisse', description:'Explore Esquisse tools, account settings, billing and API guides.' }

export default function HelpCenter(){
  return <div className="hc-wrap">
    <section className="hc-hero">
      <h1 className="hc-metal">How can we help?</h1>
      <HelpSearch/>
    </section>
    <Popular>
      {guides.slice(0,8).map(g=><a key={g.slug} className="hc-slide" href={guideUrl(g)}>
        <span>{topics[g.topic][0]}</span><h3>{g.title}</h3><p>{g.summary}</p>
      </a>)}
    </Popular>
    <section className="hc-browse">
      <h2 className="hc-metal">Browse by topics</h2>
      <div className="hc-grid">
        {(Object.keys(topics) as Topic[]).map(id=>{
          const [name,description,icon] = topics[id]
          const count = guides.filter(g=>g.topic===id).length
          return <a key={id} href={home+'/'+id}>
            <AccountIcon name={icon}/><h3>{name}</h3><p>{description}</p>
            <small>{count} {count===1?'article':'articles'}</small>
          </a>
        })}
      </div>
    </section>
  </div>
}
