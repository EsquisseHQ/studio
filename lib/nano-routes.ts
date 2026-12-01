export const nanoModel = 'gemini-3-pro-image'
export const supplierVersion = 'v0.01'
export const nanoRoutes = {
  'nano-getvibe': { supplier: 'GetVibe White', source: 'https://getvibeapi.com/model/nano-banana-pro', standardCents: 3.75, fourKCents: 5, estimated: true },
  'nano-rendergrid': { supplier: 'Rendergrid', source: 'https://rendergrid.io/models/nano-banana-pro', standardCents: 4, fourKCents: 7, estimated: false },
  'nano-google': { supplier: 'Google Cloud', source: 'https://cloud.google.com/model-garden/pricing', standardCents: 13.4, fourKCents: 24, estimated: true }
} as const
export type NanoRoute = keyof typeof nanoRoutes
export function isNanoRoute(value: unknown): value is NanoRoute {
  return typeof value === 'string' && Object.hasOwn(nanoRoutes, value)
}
export const nanoFeeCents = 0
export function nanoPrice(route: NanoRoute, resolution: string) {
  return resolution === '4K' ? nanoRoutes[route].fourKCents : nanoRoutes[route].standardCents
}
