import { and, asc, eq } from 'drizzle-orm'
import { db } from '../../db/index.js'
import { courseModules, fileBlobs, fileObjects, resources } from '../../db/schema.js'
import { NotFoundError } from '../../utils/errors.js'
import { requireEnrolledCourse } from './courses.access.js'

export interface CourseMaterialDto {
  fileId: string
  moduleId: number
  title: string
  originalName: string
  mimeType: string
  sizeBytes: number
  authorName: string | null
  license: string
  downloadUrl: string
}

export async function listCourseMaterials(
  courseId: number,
  publicCourseId: number,
): Promise<CourseMaterialDto[]> {
  const rows = await db
    .select({
      fileId: fileObjects.id,
      moduleId: courseModules.id,
      title: fileObjects.displayName,
      originalName: fileObjects.originalName,
      mimeType: fileObjects.mimeType,
      sizeBytes: fileObjects.sizeBytes,
      authorName: fileObjects.authorName,
      license: fileObjects.license,
    })
    .from(courseModules)
    .innerJoin(resources, eq(resources.moduleId, courseModules.id))
    .innerJoin(fileObjects, eq(fileObjects.id, resources.fileObjectId))
    .where(and(eq(courseModules.courseId, courseId), eq(courseModules.visible, true)))
    .orderBy(asc(courseModules.position), asc(courseModules.id))

  return rows.map((r) => ({
    fileId: r.fileId,
    moduleId: r.moduleId,
    title: r.title,
    originalName: r.originalName,
    mimeType: r.mimeType,
    sizeBytes: Number(r.sizeBytes),
    authorName: r.authorName,
    license: r.license,
    downloadUrl: `/api/v1/courses/${publicCourseId}/materials/${r.fileId}/download`,
  }))
}

export async function getCourseMaterialBinary(
  userId: string,
  rawCourseId: number,
  fileId: string,
) {
  const { course } = await requireEnrolledCourse(userId, rawCourseId)

  const [row] = await db
    .select({
      fileId: fileObjects.id,
      originalName: fileObjects.originalName,
      mimeType: fileObjects.mimeType,
      sizeBytes: fileObjects.sizeBytes,
      content: fileBlobs.content,
    })
    .from(courseModules)
    .innerJoin(resources, eq(resources.moduleId, courseModules.id))
    .innerJoin(fileObjects, eq(fileObjects.id, resources.fileObjectId))
    .innerJoin(fileBlobs, eq(fileBlobs.fileObjectId, fileObjects.id))
    .where(
      and(
        eq(courseModules.courseId, course.id),
        eq(courseModules.visible, true),
        eq(fileObjects.id, fileId),
      ),
    )
    .limit(1)

  if (!row) {
    throw new NotFoundError('Course material not found')
  }

  return row
}
