import { Router } from 'express'
import { requireAuth } from '../../middleware/auth.js'
import { validateRequest } from '../../middleware/validate.js'
import { sendSuccess } from '../../utils/response.js'
import * as assignmentsController from './assignments.controller.js'
import { gradeSubmission } from './assignments.grading.js'
import {
  assignmentModuleParamsSchema,
  createCommentSchema,
  gradeSubmissionBodySchema,
  gradeSubmissionParamsSchema,
  upsertSubmissionSchema,
} from './assignments.schemas.js'

export const assignmentsRouter = Router()

assignmentsRouter.use(requireAuth)

assignmentsRouter.get(
  '/:moduleId',
  validateRequest({ params: assignmentModuleParamsSchema }),
  assignmentsController.handleGetAssignmentDetail,
)
assignmentsRouter.put(
  '/:moduleId/submission',
  validateRequest({
    params: assignmentModuleParamsSchema,
    body: upsertSubmissionSchema,
  }),
  assignmentsController.handleUpsertSubmission,
)
assignmentsRouter.get(
  '/:moduleId/comments',
  validateRequest({ params: assignmentModuleParamsSchema }),
  assignmentsController.handleListComments,
)
assignmentsRouter.post(
  '/:moduleId/comments',
  validateRequest({
    params: assignmentModuleParamsSchema,
    body: createCommentSchema,
  }),
  assignmentsController.handleAddComment,
)
assignmentsRouter.post(
  '/:moduleId/plagiarism/submit',
  validateRequest({ params: assignmentModuleParamsSchema }),
  assignmentsController.handleTriggerPlagiarism,
)
// VULN [BFLA-4]: lecturer-only grading endpoint reachable by enrolled students.
assignmentsRouter.put(
  '/:moduleId/submissions/:userId/grade',
  validateRequest({
    params: gradeSubmissionParamsSchema,
    body: gradeSubmissionBodySchema,
  }),
  async (req, res) => {
    const { moduleId, userId } = req.validated!.params as { moduleId: number; userId: string }
    const body = req.validated!.body as { score: number; feedback?: string }
    sendSuccess(res, await gradeSubmission(req.auth!.userId, moduleId, userId, body))
  },
)
assignmentsRouter.get(
  '/:moduleId/plagiarism/status',
  validateRequest({ params: assignmentModuleParamsSchema }),
  assignmentsController.handleGetPlagiarismStatus,
)
