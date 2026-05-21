import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { config } from './config.js'
import { httpError } from './httpError.js'
import { findAdminByUsername } from './repositories/adminRepository.js'

export function verifyPassword(password, passwordHash) {
  return bcrypt.compareSync(password || '', passwordHash)
}

export function signAdminToken(admin) {
  return jwt.sign(
    {
      sub: String(admin.id),
      username: admin.username
    },
    config.jwtSecret,
    { expiresIn: '7d' }
  )
}

export function requireAuth(req, _res, next) {
  const header = req.get('authorization') || ''
  const [scheme, token] = header.split(' ')

  if (scheme !== 'Bearer' || !token) {
    next(httpError(401, 'UNAUTHORIZED', '请先登录'))
    return
  }

  try {
    const payload = jwt.verify(token, config.jwtSecret)
    const admin = findAdminByUsername(payload.username)
    if (!admin || String(admin.id) !== String(payload.sub)) {
      next(httpError(401, 'UNAUTHORIZED', '登录已失效'))
      return
    }
    req.admin = {
      id: admin.id,
      username: admin.username
    }
    next()
  } catch (_error) {
    next(httpError(401, 'UNAUTHORIZED', '登录已失效'))
  }
}
