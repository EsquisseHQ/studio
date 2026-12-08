import { PendingCard, PendingList } from './pending-menu'

const resources = [
  {name:'API', image:'concrete'},
  {name:'Documentation', image:'iris'}
]

export function MoreMenu({onOpenGitHub}:{onOpenGitHub:()=>void}) {
  return <>
    <div className="image-modes more-resources">
      <button type="button" className="github-card" aria-haspopup="dialog" onClick={onOpenGitHub}>
        <img src="/studies/chrome.webp" alt="" loading="lazy" /><strong>GitHub</strong>
      </button>{resources.map(resource =>
      <PendingCard key={resource.name} name={resource.name}>
        <img src={'/studies/' + resource.image + '.webp'} alt="" loading="lazy" />
      </PendingCard>)}</div>
    <PendingList className="image-menu-columns community-shortcuts" names={['Status', 'Enterprise', 'About']} />
  </>
}
