import { Navigation } from '../../navigation'

export const metadata = { title: 'Studio API · Esquisse' }

export default function ApiPage() {
  return <><Navigation /><main className="workspace directory">
    <div className="page-head"><h1>Studio API</h1></div>
    <p className="pricing-intro">The image studio uses these endpoints to quote a render, track it and download the result.</p>
    <div className="table-box"><table>
      <caption>Image studio endpoints</caption>
      <thead><tr><th>Request</th><th>Inputs</th></tr></thead>
      <tbody>
        <tr><td><code>POST /api/studio/quote</code></td><td>Image format and model</td></tr>
        <tr><td><code>POST /api/studio/generate</code></td><td>Accepted quote ID and prompt</td></tr>
        <tr><td><code>POST /api/studio/status</code></td><td>Quote ID</td></tr>
        <tr><td><code>GET /api/studio/image</code></td><td>Render ID in the <code>id</code> query parameter</td></tr>
        <tr><td><code>GET /api/studio/receipt</code></td><td>Render ID in the <code>id</code> query parameter</td></tr>
      </tbody>
    </table></div>
  </main></>
}
