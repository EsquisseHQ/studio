const repository = 'https://github.com/EsquisseHQ/studio'

const resources = [
  {name:'GitHub', href:repository, image:'chrome'},
  {name:'API', href:'/more/api', image:'concrete'},
  {name:'Documentation', href:repository + '/wiki', image:'iris'}
]

export function MoreMenu() {
  return <>
    <div className="image-modes more-resources">{resources.map(resource =>
      <a key={resource.name} href={resource.href}>
        <img src={'/studies/' + resource.image + '.webp'} alt="" loading="lazy" />
        <strong>{resource.name}</strong>
      </a>)}</div>
    <div className="image-menu-columns community-shortcuts">
      <a href={repository + '/actions/workflows/studio.yml'}>Status</a>
      <a href="/more/enterprise">Enterprise</a>
      <a href={repository + '/blob/main/MANIFESTO.md'}>About</a>
    </div>
  </>
}
