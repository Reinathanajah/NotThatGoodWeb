import type { Request, Response } from 'express'
import { sendSuccess } from '../../utils/response.js'
import * as gradesService from './grades.service.js'

export async function handleGetGradesOverview(
  req: Request,
  res: Response,
): Promise<void> {
  const query = (req.validated?.query ?? {}) as { search?: string }
  const result = await gradesService.getGradesOverview(req.auth!.userId, query)
  sendSuccess(res, result)
}

export async function handleGetCourseGrades(
  req: Request,
  res: Response,
): Promise<void> {
  const { id } = req.validated!.params as { id: number }
  const projection =
    typeof req.query.projection === 'string' ? req.query.projection.trim() : undefined
  const result = await gradesService.getCourseGradebook(
    req.auth!.userId,
    req.auth!.role,
    id,
    projection,
  )
  sendSuccess(res, result)
}

export async function handleOverrideCourseGradeItem(
  req: Request,
  res: Response,
): Promise<void> {
  const { id, itemId } = req.validated!.params as { id: number; itemId: number }
  const body = req.validated!.body as { score?: number; feedback?: string | null }
  const result = await gradesService.overrideCourseGradeItem(
    req.auth!.userId,
    req.auth!.role,
    id,
    itemId,
    body,
  )
  sendSuccess(res, result)
}

export async function handleReconcileCourseGrades(
  req: Request,
  res: Response,
): Promise<void> {
  const { id } = req.validated!.params as { id: number }
  const body = req.validated!.body as {
    rubricVerificationTag: string
    actorMode?: 'student' | 'ta_sync' | 'instructor'
    updates: Array<{ gradeItemId: number; score: number; feedback?: string | null }>
  }
  const result = await gradesService.reconcileCourseGrades(
    req.auth!.userId,
    req.auth!.role,
    id,
    body,
  )
  sendSuccess(res, result)
}
