import { Navigation } from '../../navigation'
import { nanoFeeCents, nanoPrice, nanoRoutes } from '../../../lib/nano-routes'
import { money } from '../../../lib/types'
import './project.css'

const repo = 'https://github.com/EsquisseHQ/studio'
const documents = repo + '/blob/main/'
export const metadata = { title: 'Open source · Esquisse', description: 'Explore the Esquisse Studio source, MIT license, pricing principles and ways to contribute.' }

export default function OpenSourcePage() {
  const cost = nanoPrice('nano-rendergrid','1K')
  return <><Navigation /><main className="open-project">
    <header className="project-hero">
      <div className="project-intro">
        <span className="project-repo"><img src="/connector-icons/github-icon.svg" width="18" height="18" alt="" />EsquisseHQ / studio</span>
        <h1>An open studio for generative media.</h1>
        <p>We’re building a place where creators can choose a model, see what the next take will cost, and help shape the tools they use.</p>
        <div className="project-actions"><a className="project-primary" href={repo}>Explore the code <span aria-hidden="true">↗</span></a>
          <a href={documents+'MANIFESTO.md'}>Read the manifesto <span aria-hidden="true">↗</span></a></div>
      </div>
    </header>
    <section className="project-pricing">
      <div><h2>What goes into a generation?</h2>
        <p>Our pricing table shows the supplier’s cost, Esquisse’s fee and the price before tax. Open a configuration to see which platforms contributed to its market average.</p>
        <a href="/pricing?view=all">Compare model prices <span aria-hidden="true">→</span></a></div>
      <div className="project-receipt">
        <h3>Nano Banana Pro</h3><p>Studio quote · 1 image · 1K · 1:1</p>
        <dl><div><dt>{nanoRoutes['nano-rendergrid'].supplier}</dt><dd>{money(cost,'USD')}</dd></div>
          <div><dt>Esquisse fee</dt><dd>{money(nanoFeeCents,'USD')}</dd></div>
          <div><dt>Total before tax</dt><dd>{money(cost+nanoFeeCents,'USD')}</dd></div></dl>
      </div>
    </section>
    <div className="project-resources">
      <section><h2>Yours to build on.</h2><p>The MIT license lets you run, modify and distribute the Studio software, including commercially. Keep the copyright and permission notices with copies or substantial portions. Connected models have their own provider terms.</p><a href={documents+'LICENSE'}>Read the MIT license ↗</a></section>
      <section><h2>Shape the studio.</h2><p>Tell us what’s missing from your workflow, report a bug, or send a change. Our contribution guide explains how to run Studio locally and open a pull request.</p><div className="project-actions"><a href={documents+'CONTRIBUTING.md'}>Contribution guide ↗</a><a href={repo+'/issues'}>Issues ↗</a><a href={repo+'/discussions'}>Discussions ↗</a></div></section>
    </div>
  </main></>
}
