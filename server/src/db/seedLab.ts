import { pool } from './index.js'
import { seedLabTargets } from './seeds/labTargets.js'

seedLabTargets()
  .catch((err) => {
    console.error('Lab seed failed:', err)
    process.exit(1)
  })
  .finally(async () => {
    await pool.end()
  })
