import dotenv from 'dotenv'
import { z } from 'zod'

dotenv.config()

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default(process.env.VERCEL_ENV === 'production' ? 'production' : 'development'),
  BACKEND_PORT: z.coerce.number().int().positive().default(3001),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  DIRECT_URL: z.string().optional(),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  UPLOAD_DIR: z.string().default('uploads'),
  MAX_UPLOAD_SIZE_BYTES: z.coerce.number().int().positive().default(104_857_600),
  PRIVATE_FILES_QUOTA_BYTES: z.coerce.number().int().positive().default(2_147_483_648),
  COMPILATIO_ENABLED: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  LAB_VULN_MODE: z
    .string()
    .optional()
    .transform((v) => {
      const normalized = v?.trim()
      if (normalized === 'bfla_bopla') return 'bfla_bopla'
      if (normalized === 'advanced_lab') return 'advanced_lab'
      return 'patched'
    }),
})

const parsed = envSchema.safeParse(process.env)
if (!parsed.success) {
  const formatted = parsed.error.issues
    .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
    .join('; ')
  throw new Error(`Invalid environment configuration: ${formatted}`)
}

const SERVERLESS_SAFE_MAX_UPLOAD_BYTES = 4_194_304
const LOCAL_MEMORY_SAFE_MAX_UPLOAD_BYTES = 26_214_400
const configuredUploadLimit = parsed.data.MAX_UPLOAD_SIZE_BYTES

export const env = {
  ...parsed.data,
  MAX_UPLOAD_SIZE_BYTES: process.env.VERCEL
    ? Math.min(configuredUploadLimit, SERVERLESS_SAFE_MAX_UPLOAD_BYTES)
    : Math.min(configuredUploadLimit, LOCAL_MEMORY_SAFE_MAX_UPLOAD_BYTES),
}

export type LabVulnMode = 'patched' | 'bfla_bopla' | 'advanced_lab'

export function getLabVulnMode(): LabVulnMode {
  const raw = (process.env.LAB_VULN_MODE ?? env.LAB_VULN_MODE).trim()
  if (raw === 'bfla_bopla') return 'bfla_bopla'
  if (raw === 'advanced_lab') return 'advanced_lab'
  return 'patched'
}

export function isBflaBoplaLabMode(): boolean {
  return getLabVulnMode() === 'bfla_bopla'
}

export function isAdvancedLabMode(): boolean {
  return getLabVulnMode() === 'advanced_lab'
}
