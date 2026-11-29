import { imageTools } from '../lib/image-tools'

const icons = [
  'M3 9V3h6 M15 3h6v6 M21 15v6h-6 M9 21H3v-6 M8 16l8-8 M11 8h5v5',
  'M5 15l9-9 4 4-9 9H5z M16 4l2-2 4 4-2 2 M3 22h18',
  'M3 4h18v16H3z M10 4v16 M10 12h11',
  'M4 3h16v18H4z M7 7h10 M7 11h6 M7 16h9',
  'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2',
  'M4 8V4h4 M16 4h4v4 M4 16v4h4 M20 16v4h-4 M8 10v1 M16 10v1 M8 15q4 4 8 0',
  'M3 3l5 17 4-7 7-4z'
]

export function ImageMenu() {
  return <>
    <div className="image-modes">
      <a href="/image#prompt"><img src="/studies/chrome.webp" alt="" /><strong>Create Image</strong></a>
      <a href="/image/edit"><img src="/studies/portrait.webp" alt="" /><strong>Edit Image</strong></a>
    </div>
    <div className="image-menu-columns">
      <section aria-labelledby="image-features-title">
        <h2 id="image-features-title">Features</h2>
        <div className="image-features">{imageTools.map((tool, i) =>
          <a key={tool.id} href={'/image/edit?tool=' + tool.id} title={tool.hint}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icons[i]} /></svg>{tool.name}
          </a>)}</div>
      </section>
      <section aria-labelledby="image-models-title">
        <h2 id="image-models-title">Models <small>Mockups</small></h2>
        <ul className="image-models">
          {['Grain 01', 'Prism Studio', 'Velvet XL', 'Ink Draft', 'Halo Light'].map(name =>
            <li key={name}>{name}</li>)}
        </ul>
      </section>
    </div>
  </>
}
