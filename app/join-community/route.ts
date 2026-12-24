import { discordInvite } from '../../lib/discord'

// Temporary redirect so a renewed invite works for existing studio links.
export function GET() {
  return Response.redirect(discordInvite, 307)
}
