'use client'

import { useId, useState } from 'react'
import { studios, studioCategories } from '../lib/studios'

export function StudiosMenu() {
  const [filter, setFilter] = useState<typeof studioCategories[number]>('All')
  const [expanded, setExpanded] = useState(false)
  const gridId = useId()
  const matches = filter === 'All' ? studios : studios.filter(studio => studio.categories.includes(filter))
  const visible = expanded ? matches : matches.slice(0, 6)
  return <>
    <div className="studio-filters" role="group" aria-label="Studio category">
      {studioCategories.map(category => <button key={category} type="button" aria-pressed={filter === category}
        onClick={() => { setFilter(category); setExpanded(false) }}>{category}</button>)}
    </div>
    <div id={gridId} className="image-modes studios-grid">
      {visible.map(studio => <a key={studio.slug} href={'/studios/' + studio.slug}>
        <img src={studio.image} loading="lazy" alt="" /><strong>{studio.name}</strong>
      </a>)}
    </div>
    {matches.length > 6 && <button className="video-more" type="button" aria-controls={gridId}
      aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? 'Less' : 'More'}</button>}
  </>
}
