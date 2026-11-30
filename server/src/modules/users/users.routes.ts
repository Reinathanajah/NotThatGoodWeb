import { Router } from 'express'
import { z } from 'zod'
import { requireAuth } from '../../middleware/auth.js'
import { validateRequest } from '../../middleware/validate.js'
import * as usersController from './users.controller.js'
import { updatePreferencesSchema, updateProfileSchema } from './users.schemas.js'

export const usersRouter = Router()

usersRouter.get('/me/profile', requireAuth, usersController.handleGetMyProfile)
usersRouter.patch(
  '/me/profile',
  requireAuth,
  validateRequest({ body: updateProfileSchema }),
  usersController.handleUpdateMyProfile,
)
usersRouter.patch(
  '/me/preferences',
  requireAuth,
  validateRequest({ body: updatePreferencesSchema }),
  usersController.handleUpdateMyPreferences,
)
// VULN [BOPLA-2]: public profile of any user, returns every column of the row.
usersRouter.get(
  '/:id',
  requireAuth,
  validateRequest({ params: z.object({ id: z.string().uuid() }) }),
  usersController.handleGetPublicProfile,
)
