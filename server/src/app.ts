import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { resolveAllowedOrigins } from './config/cors.js'
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js'
import { authRouter } from './modules/auth/auth.routes.js'
import { coursesRouter } from './modules/courses/courses.routes.js'
import { gradesRouter } from './modules/grades/grades.routes.js'
import { healthRouter } from './modules/health/health.routes.js'
import { i18nRouter } from './modules/i18n/i18n.routes.js'
import { reportsRouter } from './modules/reports/reports.routes.js'
import { usersRouter } from './modules/users/users.routes.js'

export function createApp() {
  const app = express()
  const allowedOrigins = resolveAllowedOrigins()

  app.set('trust proxy', 1)
  app.use(helmet())
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.has(origin)) {
          callback(null, true)
          return
        }
        callback(null, false)
      },
      credentials: true,
    }),
  )
  app.use(express.json({ limit: '1mb' }))
  app.use(express.urlencoded({ extended: true }))

  app.use('/api/v1/health', healthRouter)
  app.use('/api/v1/auth', authRouter)
  app.use('/api/v1/users', usersRouter)
  app.use('/api/v1/i18n', i18nRouter)
  app.use('/api/v1/courses', coursesRouter)
  app.use('/api/v1/grades', gradesRouter)
  app.use('/api/v1/reports', reportsRouter)

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
