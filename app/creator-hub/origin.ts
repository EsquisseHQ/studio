export function guideOrigin(request:Request) {
  const url = new URL(request.url)
  // Next normalizes loopback addresses to localhost. Preserve the reader's URL in Markdown.
  const host = request.headers.get('host') ?? ''
  if (/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host)) return url.protocol+'//'+host
  const configured = process.env.ESQUISSE_PUBLIC_ORIGIN || process.env.BETTER_AUTH_URL
  return configured ? new URL(configured).origin : url.origin
}
