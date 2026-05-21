import { Router } from 'express'
import { requireAuth, signAdminToken, verifyPassword } from '../auth.js'
import { httpError } from '../httpError.js'
import { findAdminByUsername } from '../repositories/adminRepository.js'
import { requireString } from '../validators.js'

export const authRoutes = Router()

authRoutes.post('/login', (req, res, next) => {
  try {
    const username = requireString(req.body?.username, '用户名')
    const password = requireString(req.body?.password, '密码')
    const admin = findAdminByUsername(username)

    if (!admin || !verifyPassword(password, admin.password_hash)) {
      throw httpError(401, 'INVALID_CREDENTIALS', '用户名或密码错误')
    }

    res.json({
      token: signAdminToken(admin),
      admin: {
        id: admin.id,
        username: admin.username
      }
    })
  } catch (error) {
    next(error)
  }
})

authRoutes.post('/logout', requireAuth, (_req, res) => {
  res.json({ ok: true })
})

authRoutes.get('/me', requireAuth, (req, res) => {
  res.json({ admin: req.admin })
})
