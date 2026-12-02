import { Router } from 'express'
import { env, getLabVulnMode } from '../../config/env.js'
import { checkDatabaseHealth } from '../../db/index.js'
import { sendSuccess } from '../../utils/response.js'

export const healthRouter = Router()

healthRouter.get('/', async (_req, res) => {
  const dbHealth = await checkDatabaseHealth()
  const labMode = getLabVulnMode()
  const modeLabel =
    labMode === 'advanced_lab'
      ? 'advanced-cert-lab'
      : labMode === 'bfla_bopla'
        ? 'bfla-bopla-lab'
        : 'patched-lab'
  sendSuccess(res, {
    service: 'notthatgoodweb-api',
    mode: modeLabel,
    environment: env.NODE_ENV,
    database: dbHealth,
    utcTime: new Date().toISOString(),
  })
})
