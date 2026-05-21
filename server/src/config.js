import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

const repoRoot = path.resolve(fileURLToPath(new URL('../..', import.meta.url)))

dotenv.config({ path: path.resolve(repoRoot, '.env') })

function resolveFromRoot(value, fallback) {
  return path.resolve(repoRoot, value || fallback)
}

export const config = {
  repoRoot,
  port: Number(process.env.SERVER_PORT || 3001),
  databaseUrl: resolveFromRoot(process.env.DATABASE_URL, './data/app.db'),
  uploadDir: resolveFromRoot(process.env.UPLOAD_DIR, './data/uploads'),
  publicBaseUrl: process.env.PUBLIC_BASE_URL || 'http://localhost:3001',
  jwtSecret: process.env.JWT_SECRET || 'local-dev-secret-replace-before-cloud',
  adminUsername: process.env.ADMIN_USERNAME || 'admin',
  adminPassword: process.env.ADMIN_PASSWORD || 'admin123456-dev-only'
}
