import { asc, eq } from 'drizzle-orm'
import { db } from '../../db/index.js'
import { browserSessions, users } from '../../db/schema.js'
import { NotFoundError } from '../../utils/errors.js'

// INTENTIONALLY VULNERABLE (lab target): these are administrator-only
// functions, but none of them checks the caller's role. See VULNERABILITIES.md.

export async function listAllUsers() {
  return db
    .select({
      id: users.id,
      username: users.username,
      email: users.email,
      fullName: users.fullName,
      role: users.role,
      studentIdNumber: users.studentIdNumber,
      isActive: users.isActive,
      lastAccessAt: users.lastAccessAt,
    })
    .from(users)
    .orderBy(asc(users.username))
}

export async function changeUserRole(
  targetUserId: string,
  role: 'student' | 'lecturer' | 'admin',
) {
  const [updated] = await db
    .update(users)
    .set({ role, updatedAt: new Date() })
    .where(eq(users.id, targetUserId))
    .returning({ id: users.id, username: users.username, role: users.role })

  if (!updated) throw new NotFoundError('User not found')
  return updated
}

export async function deactivateUser(targetUserId: string) {
  const [updated] = await db
    .update(users)
    .set({ isActive: false, updatedAt: new Date() })
    .where(eq(users.id, targetUserId))
    .returning({ id: users.id, username: users.username, isActive: users.isActive })

  if (!updated) throw new NotFoundError('User not found')

  await db
    .update(browserSessions)
    .set({ revokedAt: new Date() })
    .where(eq(browserSessions.userId, targetUserId))

  return updated
}
