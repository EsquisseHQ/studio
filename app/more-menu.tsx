import { PendingCard, PendingList } from './pending-menu'

const resources = [
  {name:'GitHub', image:'chrome'},
  {name:'API', image:'concrete'},
  {name:'Documentation', image:'iris'}
]

export function MoreMenu() {
  return <>
    <div className="image-modes more-resources">{resources.map(resource =>
      <PendingCard key={resource.name} name={resource.name}>
        <img src={'/studies/' + resource.image + '.webp'} alt="" loading="lazy" />
      </PendingCard>)}</div>
    <PendingList className="image-menu-columns community-shortcuts" names={['Status', 'Enterprise', 'About']} />
  </>
}
