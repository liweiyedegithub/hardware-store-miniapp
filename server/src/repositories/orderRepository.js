import { getDb } from '../db.js'
import { httpError } from '../httpError.js'

const orderSelect = `
  SELECT
    id,
    contact_name,
    contact_phone,
    total,
    count,
    status,
    admin_note,
    created_at,
    updated_at
  FROM orders
`

function toOrder(row, items = []) {
  return {
    id: row.id,
    _id: String(row.id),
    contact: {
      name: row.contact_name,
      phone: row.contact_phone
    },
    total: row.total,
    count: row.count,
    status: row.status,
    admin_note: row.admin_note,
    items,
    createdAt: Date.parse(row.created_at),
    updatedAt: Date.parse(row.updated_at),
    created_at: row.created_at,
    updated_at: row.updated_at
  }
}

function itemsForOrderIds(orderIds) {
  if (!orderIds.length) {
    return new Map()
  }

  const placeholders = orderIds.map(() => '?').join(', ')
  const rows = getDb()
    .prepare(
      `
        SELECT order_id, product_ref, name, model, price, unit, quantity, subtotal
        FROM order_items
        WHERE order_id IN (${placeholders})
        ORDER BY sort_order ASC, id ASC
      `
    )
    .all(...orderIds)

  const byOrder = new Map()
  for (const row of rows) {
    const items = byOrder.get(row.order_id) || []
    items.push({
      id: row.product_ref,
      name: row.name,
      model: row.model,
      price: row.price,
      unit: row.unit,
      quantity: row.quantity,
      subtotal: row.subtotal
    })
    byOrder.set(row.order_id, items)
  }
  return byOrder
}

function hydrateOrders(rows) {
  const byOrder = itemsForOrderIds(rows.map((row) => row.id))
  return rows.map((row) => toOrder(row, byOrder.get(row.id) || []))
}

export function listOrders({ q, status } = {}) {
  const where = []
  const params = []

  if (status) {
    where.push('orders.status = ?')
    params.push(status)
  }

  if (q) {
    where.push(`
      (
        orders.contact_name LIKE ?
        OR orders.contact_phone LIKE ?
        OR EXISTS (
          SELECT 1 FROM order_items
          WHERE order_items.order_id = orders.id
          AND order_items.name LIKE ?
        )
      )
    `)
    params.push(`%${q}%`, `%${q}%`, `%${q}%`)
  }

  return hydrateOrders(
    getDb()
      .prepare(
        `
          ${orderSelect}
          ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
          ORDER BY orders.id DESC
        `
      )
      .all(...params)
  )
}

export function getOrder(id) {
  const row = getDb()
    .prepare(
      `
        ${orderSelect}
        WHERE id = ?
      `
    )
    .get(id)
  if (!row) {
    throw httpError(404, 'ORDER_NOT_FOUND', '订单不存在')
  }
  return hydrateOrders([row])[0]
}

export function createOrder(input) {
  const now = input.createdAt ? new Date(input.createdAt).toISOString() : new Date().toISOString()
  const contact = input.contact || {}
  const items = Array.isArray(input.items) ? input.items : []
  const db = getDb()

  const create = db.transaction(() => {
    const result = db
      .prepare(
        `
          INSERT INTO orders (
            contact_name, contact_phone, total, count, status, admin_note, created_at, updated_at
          )
          VALUES (?, ?, ?, ?, 'new', '', ?, ?)
        `
      )
      .run(contact.name || '', contact.phone || '', input.total || 0, input.count || 0, now, now)

    const insertItem = db.prepare(
      `
        INSERT INTO order_items (
          order_id, product_ref, name, model, price, unit, quantity, subtotal, sort_order
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `
    )

    items.forEach((item, index) => {
      insertItem.run(
        result.lastInsertRowid,
        String(item.id || ''),
        item.name || '未命名商品',
        item.model || '',
        Number(item.price || 0),
        item.unit || '件',
        Number(item.quantity || 1),
        Number(item.subtotal || 0),
        index + 1
      )
    })

    return result.lastInsertRowid
  })

  return getOrder(create())
}

export function updateOrder(id, input) {
  getOrder(id)
  const now = new Date().toISOString()
  getDb()
    .prepare(
      `
        UPDATE orders
        SET status = ?, admin_note = ?, updated_at = ?
        WHERE id = ?
      `
    )
    .run(input.status, input.admin_note ?? '', now, id)
  return getOrder(id)
}

export function deleteOrder(id) {
  getOrder(id)
  getDb().prepare('DELETE FROM orders WHERE id = ?').run(id)
}
