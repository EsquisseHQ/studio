import type { ReactNode } from 'react'

export function WipBadge() {
  return <small className="image-wip" title="Work in progress">WIP</small>
}

export function PendingCard({ name, children }: { name: string; children?: ReactNode }) {
  return <div className="image-mode-pending">{children}<strong>{name} <WipBadge /></strong></div>
}

export function PendingList({ names, className = 'image-features image-pending-features' }: { names: readonly string[]; className?: string }) {
  return <ul className={className}>{names.map(name =>
    <li key={name}>{name}<WipBadge /></li>)}</ul>
}
