import type { Response } from 'express'

export function sendSuccess<T>(
  res: Response,
  data: T,
  meta?: Record<string, unknown>,
  statusCode = 200,
): void {
  res.status(statusCode).json({
    ok: true,
    data,
    ...(meta ? { meta } : {}),
  })
}

export function sendCreated<T>(
  res: Response,
  data: T,
  meta?: Record<string, unknown>,
): void {
  sendSuccess(res, data, meta, 201)
}

const SCRIPTABLE_MIME_PREFIXES = [
  'text/html',
  'image/svg',
  'application/xhtml',
  'text/xml',
  'application/xml',
  'application/javascript',
  'text/javascript',
]

export function sendFileBuffer(
  res: Response,
  options: {
    filename: string
    mimeType: string
    buffer: Buffer
    disposition: 'attachment' | 'inline'
    isSeededStub?: boolean
    allowInlineScriptableHtml?: boolean
  },
): void {
  const safeFilename = options.filename.replace(/["\\\r\n]/g, '_')
  const baseMime = options.mimeType.split(';')[0].trim().toLowerCase()
  const isScriptable = SCRIPTABLE_MIME_PREFIXES.some((p) => baseMime.startsWith(p))
  const allowTrustedHtmlInline =
    Boolean(options.allowInlineScriptableHtml) && baseMime === 'text/html'

  const effectiveDisposition: 'attachment' | 'inline' =
    isScriptable && !allowTrustedHtmlInline ? 'attachment' : options.disposition

  res.setHeader('Content-Type', options.mimeType)
  res.setHeader(
    'Content-Disposition',
    `${effectiveDisposition}; filename="${safeFilename}"`,
  )
  res.setHeader('X-Content-Type-Options', 'nosniff')
  if (allowTrustedHtmlInline) {
    res.setHeader('Content-Security-Policy', 'sandbox allow-scripts')
  } else if (isScriptable) {
    res.setHeader('Content-Security-Policy', 'sandbox')
  }
  if (options.isSeededStub) {
    res.setHeader('X-Content-Fallback', 'seeded-placeholder')
  }
  res.status(200).send(options.buffer)
}
