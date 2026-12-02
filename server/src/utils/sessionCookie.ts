import type { Request, Response } from 'express'

export const SESSION_COOKIE_NAME = 'sf_session'

export function parseCookieValue(cookieHeader: string | undefined, name: string): string | null {
  if (!cookieHeader) return null
  const prefix = `${name}=`
  for (const part of cookieHeader.split(';')) {
    const trimmed = part.trim()
    if (!trimmed.startsWith(prefix)) continue
    const raw = trimmed.slice(prefix.length)
    try {
      return decodeURIComponent(raw)
    } catch {
      return raw
    }
  }
  return null
}

function isSecureCookieRequest(req: Request): boolean {
  if (req.secure) return true
  const proto = req.headers['x-forwarded-proto']
  if (typeof proto === 'string' && proto.split(',')[0]?.trim().toLowerCase() === 'https') {
    return true
  }
  return Boolean(process.env.VERCEL)
}

export function setSessionCookie(
  req: Request,
  res: Response,
  accessToken: string,
  expiresAtIso: string,
): void {
  const maxAgeMs = Math.max(60_000, new Date(expiresAtIso).getTime() - Date.now())
  res.cookie(SESSION_COOKIE_NAME, accessToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecureCookieRequest(req),
    path: '/api',
    maxAge: maxAgeMs,
  })
}

export function clearSessionCookie(req: Request, res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecureCookieRequest(req),
    path: '/api',
  })
}
