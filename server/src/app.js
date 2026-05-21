import express from 'express'
import cors from 'cors'
import { getDb } from './db.js'

export function createApp() {
  getDb()
  const app = express()
  app.use(cors())
  app.use(express.json({ limit: '2mb' }))

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'hardware-store-admin-server' })
  })

  app.use((err, _req, res, _next) => {
    console.error(err)
    res.status(err.status || 500).json({
      error: {
        code: err.code || 'INTERNAL_ERROR',
        message: err.message || '服务器错误'
      }
    })
  })

  return app
}
