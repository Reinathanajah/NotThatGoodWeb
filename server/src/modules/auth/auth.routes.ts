import { Router } from 'express'
import { requireAuth } from '../../middleware/auth.js'
import { createRateLimiter } from '../../middleware/rateLimit.js'
import { validateRequest } from '../../middleware/validate.js'
import * as authController from './auth.controller.js'
import {
  forgotPasswordSchema,
  loginSchema,
  mobileQrExchangeSchema,
  resetPasswordSchema,
  sessionIdParamsSchema,
} from './auth.schemas.js'

export const authRouter = Router()

const loginAccountLimiter = createRateLimiter({
  prefix: 'auth-login-acct',
  windowMs: 5 * 60_000,
  maxHits: 25,
  keyResolver: (req) =>
    typeof req.body?.identifier === 'string'
      ? req.body.identifier.trim().toLowerCase().slice(0, 120)
      : undefined,
  message: 'Too many login attempts for this account. Please wait a few minutes.',
})

const loginIpLimiter = createRateLimiter({
  prefix: 'auth-login-ip',
  windowMs: 5 * 60_000,
  maxHits: 60,
  message: 'Too many login requests from this network. Please wait a few minutes.',
})

const forgotPasswordLimiter = createRateLimiter({
  prefix: 'auth-forgot',
  windowMs: 15 * 60_000,
  maxHits: 8,
  message: 'Too many password reset requests. Please try again later.',
})

const resetPasswordLimiter = createRateLimiter({
  prefix: 'auth-reset',
  windowMs: 15 * 60_000,
  maxHits: 10,
  message: 'Too many password reset confirmation attempts. Please try again later.',
})

const qrExchangeLimiter = createRateLimiter({
  prefix: 'auth-qr',
  windowMs: 5 * 60_000,
  maxHits: 15,
  message: 'Too many mobile pairing requests. Please wait a few minutes.',
})

authRouter.post(
  '/login',
  loginIpLimiter,
  loginAccountLimiter,
  validateRequest({ body: loginSchema }),
  authController.handleLogin,
)
authRouter.post(
  '/forgot-password',
  forgotPasswordLimiter,
  validateRequest({ body: forgotPasswordSchema }),
  authController.handleForgotPassword,
)
authRouter.post(
  '/reset-password',
  resetPasswordLimiter,
  validateRequest({ body: resetPasswordSchema }),
  authController.handleResetPassword,
)
authRouter.post(
  '/mobile-qr/exchange',
  qrExchangeLimiter,
  validateRequest({ body: mobileQrExchangeSchema }),
  authController.handleExchangeMobileQr,
)

authRouter.post('/logout', requireAuth, authController.handleLogout)
authRouter.get('/me', requireAuth, authController.handleMe)
authRouter.get('/sessions', requireAuth, authController.handleListSessions)
authRouter.delete(
  '/sessions/:sessionId',
  requireAuth,
  validateRequest({ params: sessionIdParamsSchema }),
  authController.handleRevokeSession,
)
authRouter.post('/mobile-qr', requireAuth, authController.handleCreateMobileQr)
