import { Label } from '../../i18n'
import { Navigation } from '../../navigation'

export const metadata = { title: 'Enterprise · Esquisse' }

export default function EnterprisePage() {
  return <><Navigation /><main className="workspace directory">
    <div className="page-head"><h1><Label text="Enterprise"/></h1></div>
    <p className="pricing-intro"><Label text="Tell the community how your team would use Esquisse and what you would need from a shared studio."/></p>
    <a className="quiet-link" href="https://github.com/EsquisseAI/esquisse/discussions"><Label text="Discuss team workflows on GitHub"/></a>
  </main></>
}
