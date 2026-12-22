import { PendingList } from './pending-menu'

export function MoreMenu() {
  return <>
    <div className="image-modes more-resources">
      <a href="/more/github">
        <img src="/studies/chrome.webp" alt="" loading="lazy" /><strong>GitHub</strong>
      </a>
      <a href="/docs" target="_blank" rel="noopener"><img src="/studies/iris.webp" alt="" loading="lazy" /><strong>Documentation</strong></a></div>
    <PendingList className="image-menu-columns community-shortcuts" names={['Studios', 'Status', 'Enterprise', 'About']} />
  </>
}
