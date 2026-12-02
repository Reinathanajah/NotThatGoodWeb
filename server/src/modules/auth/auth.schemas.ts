import { z } from 'zod'

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Username or email is required').max(255),
  password: z.string().min(1, 'Password is required').max(72, 'Password must not exceed 72 characters'),
})

export const forgotPasswordSchema = z.object({
  identifier: z.string().trim().min(1, 'Username or email is required').max(255),
})

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(16, 'Invalid reset token').max(256),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password must not exceed 72 characters'),
})

export const sessionIdParamsSchema = z.object({
  sessionId: z.string().uuid('Invalid session ID'),
})

export const mobileQrExchangeSchema = z.object({
  qrToken: z.string().trim().min(16, 'Invalid QR token'),
})
