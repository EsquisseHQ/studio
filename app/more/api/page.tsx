import { Navigation } from '../../navigation'

import { ApiKeys } from './keys'
import './api.css'

export const metadata = { title: 'Studio API · Esquisse' }

export default function ApiPage() {
  return <><Navigation /><main className="workspace directory">
    <div className="page-head"><h1>Studio API</h1></div>
    <p className="pricing-intro">Create or edit an image with an Esquisse key. Use the free simulator to test your integration. Nano Banana Pro runs through Rendergrid in the local pilot with funded API credit.</p>
    <ApiKeys/>
    <h2>Generate an image</h2>
    <pre className="api-example">{`curl "$ESQUISSE_URL/v1/images/generations" \\
  -H "Authorization: Bearer $ESQUISSE_API_KEY" \\
  -H "Idempotency-Key: image-001" \\
  -H "Content-Type: application/json" \\
  -d '{"model":"esquisse-demo","prompt":"Amber glass in morning light"}'`}</pre>
    <p>Set ESQUISSE_URL to your studio origin. For a live image, use <code>nano-banana-pro</code>. To edit, include <code>references</code> with up to four objects containing a name and base64 image data (PNG, JPEG or WebP, up to 1024 px per side).</p>
    <p>The response includes an image URL and a receipt. Download the image using the same account’s Bearer key. Retry the original request with the same Idempotency-Key to recover its result. Each account can start 100 API requests per UTC day. <a href="/pricing">See supplier costs and Esquisse fees.</a></p>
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
