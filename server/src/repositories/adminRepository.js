import { getDb } from '../db.js'

export function findAdminByUsername(username) {
  return getDb()
    .prepare(
      `
        SELECT id, username, password_hash, created_at, updated_at
        FROM admins
        WHERE username = ?
      `
    )
    .get(username)
}
