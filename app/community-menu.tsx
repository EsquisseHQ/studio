import { PendingCard, PendingList } from './pending-menu'
export function CommunityMenu() {
  return <>
    <div className="image-modes shot-mode">
      <PendingCard name="Shot" />
    </div>
    <PendingList className="image-menu-columns community-shortcuts" names={['Discovery', 'Discord', 'Our GitHub', 'Affiliation']} />
  </>
}
