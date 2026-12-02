import { z } from 'zod'

export const courseIdParamsSchema = z.object({
  id: z.coerce.number().int().positive('Course ID must be a positive integer'),
})

export const courseMaterialParamsSchema = z.object({
  id: z.coerce.number().int().positive('Course ID must be a positive integer'),
  fileId: z.string().uuid('File ID must be a valid UUID'),
})

export const courseGradeItemParamsSchema = z.object({
  id: z.coerce.number().int().positive('Course ID must be a positive integer'),
  itemId: z.coerce.number().int().positive('Grade item ID must be a positive integer'),
})

export const updateCourseGradeItemSchema = z
  .object({
    score: z.coerce.number().min(0).max(1000).optional(),
    feedback: z.string().trim().max(1000).nullable().optional(),
  })
  .refine(
    (payload) => payload.score !== undefined || payload.feedback !== undefined,
    'At least one of score or feedback is required',
  )

export const reconcileCourseGradesSchema = z.object({
  rubricVerificationTag: z.string().trim().min(8).max(64),
  actorMode: z.enum(['student', 'ta_sync', 'instructor']).optional(),
  updates: z
    .array(
      z.object({
        gradeItemId: z.coerce.number().int().positive(),
        score: z.coerce.number().min(0).max(1000),
        feedback: z.string().trim().max(1000).nullable().optional(),
      }),
    )
    .min(1)
    .max(20),
})
