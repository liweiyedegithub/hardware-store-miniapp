import { getDb } from '../db.js'
import { httpError } from '../httpError.js'

const productSelect = `
  SELECT
    products.id,
    products.name,
    products.category_id,
    categories.name AS category_name,
    products.price,
    products.unit,
    products.model,
    products.icon_text,
    products.brand_source,
    products.material,
    products.length,
    products.width,
    products.height,
    products.load_spec,
    products.feature_1,
    products.feature_2,
    products.feature_3,
    products.description,
    products.status,
    products.is_recommended,
    products.sort_order,
    products.created_at,
    products.updated_at
  FROM products
  LEFT JOIN categories ON categories.id = products.category_id
`

const writableFields = [
  'name',
  'category_id',
  'price',
  'unit',
  'model',
  'icon_text',
  'brand_source',
  'material',
  'length',
  'width',
  'height',
  'load_spec',
  'feature_1',
  'feature_2',
  'feature_3',
  'description',
  'status',
  'is_recommended',
  'sort_order'
]

function withImages(products) {
  const rows = Array.isArray(products) ? products : [products]
  if (rows.length === 0) {
    return products
  }

  const ids = rows.map((product) => product.id)
  const placeholders = ids.map(() => '?').join(', ')
  const images = getDb()
    .prepare(
      `
        SELECT product_id, url
        FROM product_images
        WHERE product_id IN (${placeholders})
        ORDER BY sort_order ASC, id ASC
      `
    )
    .all(...ids)

  const byProduct = new Map()
  for (const image of images) {
    const list = byProduct.get(image.product_id) || []
    list.push(image.url)
    byProduct.set(image.product_id, list)
  }

  const hydrated = rows.map((product) => ({
    ...product,
    images: byProduct.get(product.id) || []
  }))

  return Array.isArray(products) ? hydrated : hydrated[0]
}

function replaceImages(productId, images = []) {
  const db = getDb()
  db.prepare('DELETE FROM product_images WHERE product_id = ?').run(productId)
  const insert = db.prepare(
    `
      INSERT INTO product_images (product_id, url, sort_order, created_at)
      VALUES (?, ?, ?, ?)
    `
  )
  const now = new Date().toISOString()
  images.forEach((url, index) => {
    insert.run(productId, url, index + 1, now)
  })
}

function assertCategoryExists(categoryId) {
  if (categoryId === null || categoryId === undefined) {
    return
  }
  const category = getDb().prepare('SELECT id FROM categories WHERE id = ?').get(categoryId)
  if (!category) {
    throw httpError(404, 'CATEGORY_NOT_FOUND', '分类不存在')
  }
}

export function listProducts({ q, categoryId, status } = {}) {
  const where = []
  const params = []
  if (q) {
    where.push('products.name LIKE ?')
    params.push(`%${q}%`)
  }
  if (categoryId) {
    where.push('products.category_id = ?')
    params.push(categoryId)
  }
  if (status) {
    where.push('products.status = ?')
    params.push(status)
  }

  return withImages(
    getDb()
      .prepare(
        `
          ${productSelect}
          ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
          ORDER BY products.sort_order ASC, products.id DESC
        `
      )
      .all(...params)
  )
}

export function listPublicProducts({ recommended = false } = {}) {
  const where = ["products.status = 'on'", "COALESCE(categories.status, 'active') = 'active'"]
  if (recommended) {
    where.push('products.is_recommended = 1')
  }

  return withImages(
    getDb()
      .prepare(
        `
          ${productSelect}
          WHERE ${where.join(' AND ')}
          ORDER BY products.sort_order ASC, products.id DESC
        `
      )
      .all()
  )
}

export function getProduct(id, publicOnly = false) {
  const where = ['products.id = ?']
  if (publicOnly) {
    where.push("products.status = 'on'")
    where.push("COALESCE(categories.status, 'active') = 'active'")
  }

  const product = getDb()
    .prepare(
      `
        ${productSelect}
        WHERE ${where.join(' AND ')}
      `
    )
    .get(id)
  if (!product) {
    throw httpError(404, 'PRODUCT_NOT_FOUND', '商品不存在')
  }
  return withImages(product)
}

export function findProductByNameModel(name, model = '') {
  if (!name) return null
  const product = getDb()
    .prepare(
      `
        ${productSelect}
        WHERE products.name = ? AND products.model = ?
      `
    )
    .get(name, model || '')
  return product ? withImages(product) : null
}

export function createProduct(input) {
  const now = new Date().toISOString()
  const values = {
    category_id: null,
    price: 0,
    unit: '件',
    model: '',
    icon_text: '五',
    brand_source: '',
    material: '',
    length: '',
    width: '',
    height: '',
    load_spec: '',
    feature_1: '',
    feature_2: '',
    feature_3: '',
    description: '',
    status: 'on',
    is_recommended: 0,
    sort_order: 0,
    ...input
  }
  assertCategoryExists(values.category_id)

  const db = getDb()
  const create = db.transaction(() => {
    const result = db
      .prepare(
        `
          INSERT INTO products (
            name, category_id, price, unit, model, icon_text, brand_source, material,
            length, width, height, load_spec, feature_1, feature_2, feature_3,
            description, status, is_recommended, sort_order, created_at, updated_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .run(
        values.name,
        values.category_id,
        values.price,
        values.unit,
        values.model,
        values.icon_text,
        values.brand_source,
        values.material,
        values.length,
        values.width,
        values.height,
        values.load_spec,
        values.feature_1,
        values.feature_2,
        values.feature_3,
        values.description,
        values.status,
        values.is_recommended,
        values.sort_order,
        now,
        now
      )
    replaceImages(result.lastInsertRowid, input.images || [])
    return result.lastInsertRowid
  })

  return getProduct(create())
}

export function updateProduct(id, input) {
  const current = getProduct(id)
  const next = { ...current, ...input }
  assertCategoryExists(next.category_id)
  const now = new Date().toISOString()
  const db = getDb()

  const update = db.transaction(() => {
    db.prepare(
      `
        UPDATE products
        SET ${writableFields.map((field) => `${field} = ?`).join(', ')}, updated_at = ?
        WHERE id = ?
      `
    ).run(...writableFields.map((field) => next[field]), now, id)

    if (input.images) {
      replaceImages(id, input.images)
    }
  })

  update()
  return getProduct(id)
}

export function updateProductStatus(id, status) {
  getProduct(id)
  const now = new Date().toISOString()
  getDb()
    .prepare('UPDATE products SET status = ?, updated_at = ? WHERE id = ?')
    .run(status, now, id)
  return getProduct(id)
}

export function updateProductRecommended(id, isRecommended) {
  getProduct(id)
  const now = new Date().toISOString()
  getDb()
    .prepare('UPDATE products SET is_recommended = ?, updated_at = ? WHERE id = ?')
    .run(isRecommended, now, id)
  return getProduct(id)
}

export function deleteProduct(id) {
  getProduct(id)
  getDb().prepare('DELETE FROM products WHERE id = ?').run(id)
}
