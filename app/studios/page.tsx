import { Navigation } from '../navigation'
import { StudiosMenu } from '../studios-menu'

export const metadata = { title: 'Studios · Esquisse' }

export default function StudiosPage() {
  return <><Navigation /><main className="workspace directory">
    <div className="page-head"><h1>Studios</h1></div>
    <StudiosMenu />
  </main></>
}
