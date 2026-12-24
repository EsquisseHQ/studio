import { useCopy } from './i18n'
import type { ReactNode } from 'react'

export function WipBadge() {
  const ui=useCopy()
  return <small className="image-wip" title={ui("Work in progress")}>WIP</small>
}

export function PendingCard({ name, children }: { name: string; children?: ReactNode }) {
  const ui=useCopy()
  return <div className="image-mode-pending">{children}<strong>{ui(name)} <WipBadge /></strong></div>
}

export function PendingList({ names, className = 'image-features image-pending-features' }: { names: readonly string[]; className?: string }) {
  const ui=useCopy()
  return <ul className={className}>{names.map(name =>
    <li key={name}>{ui(name)}<WipBadge /></li>)}</ul>
}
