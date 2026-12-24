'use client'
import { useCopy } from '../i18n'
import { WipBadge } from '../pending-menu'
import { useEffect, useRef, useState } from 'react'
import { type PackView,packPath } from '../../lib/creator-packs'
import { CommunityIcon as Icon } from '../community/icons'
import { AccountIcon } from '../account-icon'
import { coverOf, countOf, shotFor, useText, packs } from './common'

const tabs=['trending','explore','following','community','favorites'] as const
const filters=['All','Image','Video','Audio','Agentic','Mixed'] as const
export function Catalog({rows,library,create,personal,login,signed,change,failed}:{
  rows:PackView[];library:PackView[];create:()=>void;personal:()=>void;login:()=>void;signed:boolean;change:(v:PackView)=>void;failed:()=>void
}){
  const ui=useCopy()
  const t=useText()
  const labels=[t('Trending','Tendances'),t('Explore','Explorer'),t('Following','Abonnements'),t('Community Packs','Packs de la communauté'),t('Favorites','Favoris')]
  const [tab,go]=useState<typeof tabs[number]>('community')
  const nav=useRef<HTMLElement>(null)
  useEffect(()=>{
    const rail=nav.current
    const selected=rail?.querySelector<HTMLElement>('[aria-current]')
    if(rail&&selected)rail.scrollLeft+=selected.getBoundingClientRect().left-rail.getBoundingClientRect().left-rail.clientWidth/2+selected.offsetWidth/2
  },[tab,t('en','fr')])
  const [filter,pick]=useState<typeof filters[number]>('All')
  const [q,query]=useState('')
  const [spot,slide]=useState(0)
  const [busy,wait]=useState('')
  const featured=['lumen','glasshouse','tideline'].map(id=>rows.find(r=>r.pack.id===id)).filter((r):r is PackView=>!!r)
  const hero=tab==='community'&&!q&&filter==='All'?featured[spot%featured.length]?.pack:null
  const list=tab==='favorites'?library.filter(v=>v.favorite):tab==='following'?rows.filter(v=>v.following):[...rows]
  if(tab==='trending')list.sort((a,b)=>(b.activity??0)-(a.activity??0))
  if(tab==='explore')list.sort((a,b)=>a.pack.title.localeCompare(b.pack.title))
  const visible=list.filter(({pack})=>{
    if(![pack.title,'@'+pack.author,pack.description,...(pack.resources||[]).map(r=>r.title)].join(' ').toLowerCase().includes(q.trim().toLowerCase()))return false
    const types=new Set([...pack.items.map(i=>shotFor(i.shot).video?'Video':'Image'),
      ...(pack.resources||[]).map(r=>r.kind==='agent'?'Agentic':r.kind[0].toUpperCase()+r.kind.slice(1)).filter(k=>k!=='Link'&&k!=='Guide')])
    return filter==='All'||(filter==='Mixed'?types.size>1:types.has(filter))
  })
  const locked=!signed&&(tab==='following'||tab==='favorites')
  async function favorite(v:PackView){
    if(!signed)return login()
    wait(v.pack.id)
    try{change(await packs<PackView>({action:'favorite',id:v.pack.id,enabled:!v.favorite}))}
    catch{failed()}finally{wait('')}
  }
  return <section className="pcat">
    <div className="pk-head">
      <h1>{ui("Packs")} <WipBadge/></h1>
      <div className="pk-row">
        <button className="pk-button" onClick={personal}><AccountIcon name="folder"/>{t('Library','Bibliothèque')}</button>
        <button className="pk-primary" onClick={create}><Icon name="plus"/>{t('Create pack','Créer un pack')}</button>
      </div>
    </div>
    <div className="pcat-bar">
      <nav ref={nav} aria-label={ui("Packs")}>{tabs.map((key,i)=><button key={key} aria-current={tab===key?'page':undefined}
        onClick={()=>{go(key);query('');pick('All')}}>{labels[i]}</button>)}</nav>
      <label><Icon name="search"/><input type="search" aria-label={t('Search packs','Rechercher un pack')} placeholder={t('Search packs','Rechercher un pack')} value={q} onChange={e=>query(e.target.value)}/></label>
    </div>
    {hero&&<article className="pcat-spot" key={hero.id}>
      <img src={hero.id==='lumen'?'/studies/coupe.webp':coverOf(hero)} alt=""/>
      <div className="pcat-copy">
        <div><AccountIcon name="sparkle"/> {t('Featured pack','À la une')}<span> / </span>@{hero.author}</div>
        <h2>{hero.title}</h2>
        <p>{hero.id==='lumen'?t('Four shots, a synth score and a director’s brief for a night drive.','Quatre plans, une bande-son synthé et un brief pour une virée nocturne.'):hero.description}</p>
        <a className="pk-button" href={packPath(hero.id)}>{t('Explore pack','Explorer le pack')} <Icon name="right"/></a>
      </div>
      <div className="pcat-controls">
        <button aria-label={t('Previous pack','Pack précédent')} onClick={()=>slide((spot+featured.length-1)%featured.length)}><Icon name="left"/></button>
        <button aria-label={t('Next pack','Pack suivant')} onClick={()=>slide((spot+1)%featured.length)}><Icon name="right"/></button>
      </div>
    </article>}
    <div className="pcat-filters">
      {filters.map((name,i)=><button key={name} aria-pressed={name===filter} onClick={()=>pick(name)}>{t(name,['Tout','Image','Vidéo','Audio','Agent','Mixte'][i])}</button>)}
    </div>
    {tab==='trending'&&<small>{t('Ranked by imports and favorites in the last seven days.','Par imports et favoris des sept derniers jours.')}</small>}
    {locked?<button className="pk-button" onClick={login}>{t('Sign in','Connexion')} <Icon name="right"/></button>:
      !visible.length?<p>{q||filter!=='All'?t('No matching packs.','Aucun résultat.'):tab==='favorites'?t('Save a pack with the heart on its cover.','Ajoute un pack avec le cœur sur sa couverture.'):t('Follow a creator from a pack to see their public releases here.','Suis un créateur depuis son pack pour voir ses publications ici.')}</p>:
      <div className="pcat-grid">{visible.map(v=>{
        const {pack}=v
        return <article key={pack.id}>
          <a href={packPath(pack.id)}>
            <div className="pcat-art"><img alt="" src={coverOf(pack)}/>
              <span><Icon name="packs"/>{countOf(pack)} {t('items','éléments')}</span>
            </div>
            <h3>{pack.title}</h3>
            <small>@{pack.author} {v.saved&&' · '+t('Imported','Importé')}</small>
          </a>
          <button className="pcat-fav" disabled={busy===pack.id} aria-label={t('Favorite ','Favori ')+pack.title} aria-pressed={!!v.favorite} onClick={()=>favorite(v)}><Icon name="heart"/></button>
        </article>
      })}</div>}
  </section>
}
