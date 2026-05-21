import express from 'express'
import cors from 'cors'
import { getDb } from './db.js'
import { authRoutes } from './routes/authRoutes.js'
import { categoryRoutes } from './routes/categoryRoutes.js'
import { productRoutes } from './routes/productRoutes.js'
import { publicRoutes } from './routes/publicRoutes.js'

export function createApp() {
  getDb()
  const app = express()
  app.use(cors())
  app.use(express.json({ limit: '2mb' }))

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'hardware-store-admin-server' })
  })

  app.use('/api/auth', authRoutes)
  app.use('/api/categories', categoryRoutes)
  app.use('/api/products', productRoutes)
  app.use('/api/public', publicRoutes)

  app.use((err, _req, res, _next) => {
    const status = err.status || (err.code === 'SQLITE_CONSTRAINT_UNIQUE' ? 409 : 500)
    if (status >= 500) {
      console.error(err)
    }
    res.status(status).json({
      error: {
        code: status === 409 ? 'CONFLICT' : err.code || 'INTERNAL_ERROR',
        message: err.message || '服务器错误'
      }
    })
  })

  return app
}
