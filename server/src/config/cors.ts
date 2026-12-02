import { env } from './env.js'

export function resolveAllowedOrigins(): Set<string> {
  const origins = new Set(
    env.CORS_ORIGIN.split(',')
      .map((item) => item.trim())
      .filter(Boolean),
  )
  for (const host of [
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
  ]) {
    if (host) origins.add(`https://${host.trim()}`)
  }
  return origins
}
