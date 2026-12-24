'use client'
import { useCopy } from './i18n'

import { PendingCard } from './pending-menu'
import { useId, useState } from 'react'
import { studios, studioCategories } from '../lib/studios'

export function StudiosMenu() {
  const ui=useCopy()
  const [filter, setFilter] = useState<typeof studioCategories[number]>('All')
  const [expanded, setExpanded] = useState(false)
  const gridId = useId()
  const matches = filter === 'All' ? studios : studios.filter(studio => studio.categories.includes(filter))
  const visible = expanded ? matches : matches.slice(0, 6)
  return <>
    <div className="studio-filters" role="group" aria-label={ui("Studio category")}>
      {studioCategories.map(category => <button key={category} type="button" aria-pressed={filter === category}
        onClick={() => { setFilter(category); setExpanded(false) }}>{category}</button>)}
    </div>
    <div id={gridId} className="image-modes studios-grid">
      {visible.map(studio => <PendingCard key={studio.slug} name={studio.name}>
        <img src={studio.image} loading="lazy" alt="" />
      </PendingCard>)}
    </div>
    {matches.length > 6 && <button className="video-more" type="button" aria-controls={gridId}
      aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? ui("Less") : ui("More")}</button>}
  </>
}
