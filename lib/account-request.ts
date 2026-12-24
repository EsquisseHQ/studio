import { accountId } from './auth'
import { StudioError } from './server'

export function checkOrigin(request: Request) {
  if (request.method !== 'GET') {
    const host = request.headers.get('host')
    const origin = request.headers.get('origin')
    const loopback = /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/i.test(host ?? '')
    const expected = process.env.ESQUISSE_PUBLIC_ORIGIN || process.env.BETTER_AUTH_URL
    if (!origin || !(loopback && [`http://${host}`, `https://${host}`].includes(origin) || expected && new URL(expected).origin === origin))
      throw new StudioError(403,'Unexpected request origin.')
  }
}

export async function requireAccount(request: Request, message='Sign in to view this account.') {
  checkOrigin(request)
  const id = await accountId(request)
  if (!id) throw new StudioError(401,message)
  return id
}
