import type { RefObject } from 'react'

const repository = 'https://github.com/EsquisseHQ/studio'

export function GitHubDialog({ref,onClose}:{ref:RefObject<HTMLDialogElement|null>;onClose:()=>void}) {
  return <dialog ref={ref} aria-labelledby="github-repository-title" className="github-dialog" onClose={onClose}
    onClick={event=>{if (event.target===event.currentTarget) ref.current?.close()}}>
    <div>
      <header><img src="/connector-icons/github-icon.svg" alt="" width="32" height="32" />
        <button type="button" aria-label="Close GitHub window" onClick={()=>ref.current?.close()}>×</button></header>
      <h2 id="github-repository-title">EsquisseHQ / studio</h2>
      <p>Explore the Studio source code or contribute to Esquisse.</p>
      <a className="github-primary" href={repository} target="_blank" rel="noopener noreferrer">Open repository ↗</a>
      <footer><a href={repository+'/issues'} target="_blank" rel="noopener noreferrer">Issues ↗</a>
        <a href={repository+'/discussions'} target="_blank" rel="noopener noreferrer">Discussions ↗</a></footer>
    </div>
  </dialog>
}
