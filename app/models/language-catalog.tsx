import { languageModels, playgroundUrl } from '../../lib/language-models'

export function LanguageCatalog() {
  return <>
    <p className="pricing-intro">Choose a language model family to prepare a prompt in the playground.</p>
    <div className="table-box"><table><thead><tr><th>Model family</th><th>Developer</th><th>Access</th></tr></thead>
      <tbody>{languageModels.map(model => <tr key={model.id}>
        <th scope="row"><a className="quiet-link" href={playgroundUrl(model.id)}>{model.name}</a></th>
        <td>{model.provider}</td><td>Playground preview</td>
      </tr>)}</tbody>
    </table></div>
    <p className="studio-note"><a className="quiet-link" href="/models?media=all">Browse image, video and audio models</a></p>
  </>
}
