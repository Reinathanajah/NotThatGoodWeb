import { Router } from 'express'
import { z } from 'zod'
import { requireAuth } from '../../middleware/auth.js'
import { validateRequest } from '../../middleware/validate.js'
import { sendSuccess } from '../../utils/response.js'
import * as adminService from './admin.service.js'

// VULN [BFLA-1..3]: the router only requires a valid login (requireAuth).
// A role check such as `if (req.auth.role !== 'admin') throw new ForbiddenError()`
// is missing, so any student can call these administrator functions.

const userIdParams = z.object({ id: z.string().uuid() })
const changeRoleBody = z.object({ role: z.enum(['student', 'lecturer', 'admin']) })

export const adminRouter = Router()

adminRouter.use(requireAuth)

adminRouter.get('/users', async (_req, res) => {
  sendSuccess(res, await adminService.listAllUsers())
})

adminRouter.patch(
  '/users/:id/role',
  validateRequest({ params: userIdParams, body: changeRoleBody }),
  async (req, res) => {
    const { id } = req.validated!.params as { id: string }
    const { role } = req.validated!.body as { role: 'student' | 'lecturer' | 'admin' }
    sendSuccess(res, await adminService.changeUserRole(id, role))
  },
)

adminRouter.delete(
  '/users/:id',
  validateRequest({ params: userIdParams }),
  async (req, res) => {
    const { id } = req.validated!.params as { id: string }
    sendSuccess(res, await adminService.deactivateUser(id))
  },
)
