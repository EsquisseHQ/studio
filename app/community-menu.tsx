import { PendingCard, WipBadge } from './pending-menu'
export function CommunityMenu({onOpenGitHub}:{onOpenGitHub:()=>void}) {
  return <>
    <div className="image-modes shot-mode">
      <PendingCard name="Shot" />
    </div>
    <ul className="image-menu-columns community-shortcuts">
      {['Discovery','Discord','Our GitHub','Affiliation'].map(name=><li key={name}>{name==='Our GitHub'
        ? <button type="button" className="github-shortcut" aria-haspopup="dialog" onClick={onOpenGitHub}>{name}</button>
        : <>{name}<WipBadge /></>}</li>)}
    </ul>
  </>
}
