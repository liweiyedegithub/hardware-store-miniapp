import { getDb } from '../db.js'
import { httpError } from '../httpError.js'

export function listCategories({ includeInactive = false } = {}) {
  const where = includeInactive ? '' : "WHERE status = 'active'"
  return getDb()
    .prepare(
      `
        SELECT id, name, sort_order, status, created_at, updated_at
        FROM categories
        ${where}
        ORDER BY sort_order ASC, id ASC
      `
    )
    .all()
}

export function getCategory(id, { includeInactive = true } = {}) {
  const category = getDb()
    .prepare(
      `
        SELECT id, name, sort_order, status, created_at, updated_at
        FROM categories
        WHERE id = ? ${includeInactive ? '' : "AND status = 'active'"}
      `
    )
    .get(id)
  if (!category) {
    throw httpError(404, 'CATEGORY_NOT_FOUND', '分类不存在')
  }
  return category
}

export function createCategory(input) {
  const now = new Date().toISOString()
  const result = getDb()
    .prepare(
      `
        INSERT INTO categories (name, sort_order, status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?)
      `
    )
    .run(input.name, input.sort_order ?? 0, input.status ?? 'active', now, now)
  return getCategory(result.lastInsertRowid)
}

export function updateCategory(id, input) {
  getCategory(id)
  const existing = getCategory(id)
  const now = new Date().toISOString()
  getDb()
    .prepare(
      `
        UPDATE categories
        SET name = ?, sort_order = ?, status = ?, updated_at = ?
        WHERE id = ?
      `
    )
    .run(
      input.name ?? existing.name,
      input.sort_order ?? existing.sort_order,
      input.status ?? existing.status,
      now,
      id
    )
  return getCategory(id)
}

export function deleteCategory(id) {
  getCategory(id)
  const now = new Date().toISOString()
  getDb()
    .prepare(
      `
        UPDATE categories
        SET status = 'inactive', updated_at = ?
        WHERE id = ?
      `
    )
    .run(now, id)
  return getCategory(id)
}
