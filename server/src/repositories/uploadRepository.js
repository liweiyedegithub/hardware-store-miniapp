import { getDb } from '../db.js'
import { httpError } from '../httpError.js'

export function createProductImage({ productId = null, url, sortOrder = 0 }) {
  const now = new Date().toISOString()
  const result = getDb()
    .prepare(
      `
        INSERT INTO product_images (product_id, url, sort_order, created_at)
        VALUES (?, ?, ?, ?)
      `
    )
    .run(productId, url, sortOrder, now)
  return getProductImage(result.lastInsertRowid)
}

export function getProductImage(id) {
  const image = getDb()
    .prepare('SELECT id, product_id, url, sort_order, created_at FROM product_images WHERE id = ?')
    .get(id)
  if (!image) {
    throw httpError(404, 'IMAGE_NOT_FOUND', '图片不存在')
  }
  return image
}

export function deleteProductImage(id) {
  getDb().prepare('DELETE FROM product_images WHERE id = ?').run(id)
}
