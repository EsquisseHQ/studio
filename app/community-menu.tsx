import { PendingCard, WipBadge } from './pending-menu'
export function CommunityMenu() {
  return <>
    <div className="image-modes shot-mode">
      <PendingCard name="Shot" />
    </div>
    <ul className="image-menu-columns community-shortcuts">
      <li>Discovery <WipBadge /></li>
      <li><a href="/join-community" target="_blank" rel="noopener noreferrer">Discord</a></li>
      <li><a href="/more/github">Our GitHub</a></li>
      <li>Affiliation <WipBadge /></li>
    </ul>
  </>
}
