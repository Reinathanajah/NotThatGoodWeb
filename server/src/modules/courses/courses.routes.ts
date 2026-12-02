import { Router, type Request, type Response } from 'express'
import { requireAuth } from '../../middleware/auth.js'
import { validateRequest } from '../../middleware/validate.js'
import * as gradesController from '../grades/grades.controller.js'
import {
  courseGradeItemParamsSchema,
  courseIdParamsSchema,
  courseMaterialParamsSchema,
  reconcileCourseGradesSchema,
  updateCourseGradeItemSchema,
} from './courses.schemas.js'
import { getCourseMaterialBinary } from './courses.service.js'

export const coursesRouter = Router()

coursesRouter.use(requireAuth)

coursesRouter.get(
  '/:id/grades',
  validateRequest({ params: courseIdParamsSchema }),
  gradesController.handleGetCourseGrades,
)

coursesRouter.patch(
  '/:id/grades/:itemId',
  validateRequest({
    params: courseGradeItemParamsSchema,
    body: updateCourseGradeItemSchema,
  }),
  gradesController.handleOverrideCourseGradeItem,
)

coursesRouter.post(
  '/:id/grades/reconcile',
  validateRequest({
    params: courseIdParamsSchema,
    body: reconcileCourseGradesSchema,
  }),
  gradesController.handleReconcileCourseGrades,
)

coursesRouter.get(
  '/:id/materials/:fileId/download',
  validateRequest({ params: courseMaterialParamsSchema }),
  async (req: Request, res: Response) => {
    const { id, fileId } = req.validated!.params as { id: number; fileId: string }
    const file = await getCourseMaterialBinary(req.auth!.userId, id, fileId)
    const safeName = file.originalName.replace(/[^A-Za-z0-9._-]/g, '_')
    const disposition = req.query.download === '1' ? 'attachment' : 'inline'

    res.setHeader('Content-Type', file.mimeType || 'application/pdf')
    res.setHeader('Content-Disposition', `${disposition}; filename="${safeName}"`)
    res.setHeader('Content-Length', String(file.content.length))
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cache-Control', 'private, no-store')
    res.status(200).send(file.content)
  },
)
