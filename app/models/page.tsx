import { Label } from '../i18n'
import { Navigation } from '../navigation'
import { LanguageCatalog } from './language-catalog'
import { Catalog } from './catalog'
export const metadata = {title:'Models · Esquisse'}
export default async function Page({searchParams}: {searchParams: Promise<{view?: string; media?: string}>}) {
  const params = await searchParams
  if (!params.media && !params.view) return <><Navigation/><main className="workspace directory"><LanguageCatalog /></main></>
  return <><Navigation/><main className="workspace directory">
    <div className="page-head"><h1><Label text="Model"/> <em><Label text="Catalog"/></em></h1><a className="quiet-link" href="/pricing"><Label text="View pricing"/></a></div>
    <Catalog view={params.view || ''} initialMedia={params.media || ''}/>
  </main></>
}
