import type { NextFunction, Request, Response } from 'express'
import { sql } from 'drizzle-orm'
import { db } from '../db/index.js'
import { rateLimitBuckets } from '../db/schema.js'
import { sha256Hex } from '../utils/crypto.js'
import { AppError } from '../utils/errors.js'

export interface RateLimitOptions {
  prefix: string
  windowMs: number
  maxHits: number
  keyResolver?: (req: Request) => string | null | undefined
  message?: string
}

function resolveClientIp(req: Request): string {
  return (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64)
}

export function createRateLimiter(options: RateLimitOptions) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const now = new Date()
      const nextWindowEnd = new Date(now.getTime() + options.windowMs)
      const ip = resolveClientIp(req)
      const customKey = options.keyResolver?.(req)
      const bucketRawKey = customKey ? `${options.prefix}:${ip}:${customKey}` : `${options.prefix}:${ip}`
      const bucketKey = `${options.prefix}:${sha256Hex(bucketRawKey).slice(0, 48)}`

      const result = await db.execute<{ hits: number; window_ends_at: Date | string }>(sql`
        INSERT INTO ${rateLimitBuckets} ("key", "hits", "window_ends_at", "updated_at")
        VALUES (${bucketKey}, 1, ${nextWindowEnd}, ${now})
        ON CONFLICT ("key") DO UPDATE SET
          "hits" = CASE
            WHEN ${rateLimitBuckets.windowEndsAt} <= ${now} THEN 1
            ELSE ${rateLimitBuckets.hits} + 1
          END,
          "window_ends_at" = CASE
            WHEN ${rateLimitBuckets.windowEndsAt} <= ${now} THEN ${nextWindowEnd}
            ELSE ${rateLimitBuckets.windowEndsAt}
          END,
          "updated_at" = ${now}
        RETURNING "hits", "window_ends_at"
      `)

      const row = result.rows[0]
      const hits = Number(row?.hits ?? 1)
      const windowEndsAt =
        row?.window_ends_at instanceof Date
          ? row.window_ends_at
          : new Date(row?.window_ends_at ?? nextWindowEnd)

      if (hits > options.maxHits) {
        const retryAfterSec = Math.max(
          1,
          Math.ceil((windowEndsAt.getTime() - now.getTime()) / 1000),
        )
        res.setHeader('Retry-After', String(retryAfterSec))
        throw new AppError(
          429,
          'RATE_LIMITED',
          options.message ?? 'Too many requests. Please wait before trying again.',
        )
      }

      next()
    } catch (err) {
      next(err)
    }
  }
}
