import { Router } from 'express'
import multer from 'multer'
import { requireAuth } from '../auth.js'
import {
  createProductTemplateWorkbook,
  createProductWorkbook,
  parseProductWorkbook,
  sendWorkbook,
  workbookBuffer
} from '../excel.js'
import {
  createProduct,
  deleteProduct,
  findProductByNameModel,
  getProduct,
  listProducts,
  updateProduct,
  updateProductRecommended,
  updateProductStatus
} from '../repositories/productRepository.js'
import {
  boolInt,
  enumValue,
  numberValue,
  optionalString,
  requireString
} from '../validators.js'
import { httpError } from '../httpError.js'
import { listCategories } from '../repositories/categoryRepository.js'

export const productRoutes = Router()
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024 } })

const stringFields = [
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
  'description'
]

function imageUrls(value) {
  if (value === undefined) {
    return undefined
  }
  if (!Array.isArray(value)) {
    throw httpError(400, 'VALIDATION_ERROR', '商品图片必须是数组')
  }
  return value.map((url, index) => {
    if (typeof url !== 'string' || url.trim() === '') {
      throw httpError(400, 'VALIDATION_ERROR', `商品图片${index + 1}不能为空`)
    }
    return url.trim()
  })
}

function productInput(body, { partial = false } = {}) {
  const input = {}

  if (!partial || body?.name !== undefined) {
    input.name = requireString(body?.name, '商品名称')
  }
  if (body?.category_id !== undefined) {
    input.category_id = body.category_id === null ? null : numberValue(body.category_id, '分类ID')
  }
  if (body?.price !== undefined) {
    input.price = numberValue(body.price, '价格', 0)
  }
  if (body?.sort_order !== undefined) {
    input.sort_order = numberValue(body.sort_order, '排序', 0)
  }
  if (body?.status !== undefined) {
    input.status = enumValue(body.status, '商品状态', ['on', 'off'], 'on')
  }
  if (body?.is_recommended !== undefined) {
    input.is_recommended = boolInt(body.is_recommended, '推荐状态', 0)
  }

  for (const field of stringFields) {
    if (body?.[field] !== undefined) {
      input[field] = optionalString(body[field], field, '')
    }
  }

  const images = imageUrls(body?.images)
  if (images !== undefined) {
    input.images = images
  }

  return input
}

productRoutes.use(requireAuth)

productRoutes.get('/', (req, res) => {
  res.json({
    products: listProducts({
      q: req.query.q,
      categoryId: req.query.category_id ? Number(req.query.category_id) : undefined,
      status: req.query.status
    })
  })
})

productRoutes.get('/export', async (_req, res, next) => {
  try {
    const buffer = await workbookBuffer(createProductWorkbook(listProducts()))
    sendWorkbook(res, `products-${new Date().toISOString().slice(0, 10)}.xlsx`, buffer)
  } catch (error) {
    next(error)
  }
})

productRoutes.get('/import-template', async (_req, res, next) => {
  try {
    const buffer = await workbookBuffer(createProductTemplateWorkbook())
    sendWorkbook(res, 'products-import-template.xlsx', buffer)
  } catch (error) {
    next(error)
  }
})

function categoryMap() {
  return new Map(listCategories({ includeInactive: true }).map((category) => [category.name, category]))
}

function stringValue(value) {
  return value === undefined || value === null ? '' : String(value).trim()
}

function importedProductInput(values, categories) {
  const categoryName = stringValue(values.category_name)
  const category = categoryName ? categories.get(categoryName) : null
  const images = stringValue(values.images)
    .split(/\r?\n|,/)
    .map((url) => url.trim())
    .filter(Boolean)

  return {
    id: stringValue(values.id),
    name: stringValue(values.name),
    category_name: categoryName,
    category_id: category?.id ?? null,
    price: numberValue(values.price, '价格', 0),
    unit: stringValue(values.unit) || '件',
    model: stringValue(values.model),
    icon_text: stringValue(values.icon_text) || '五',
    brand_source: stringValue(values.brand_source),
    material: stringValue(values.material),
    length: stringValue(values.length),
    width: stringValue(values.width),
    height: stringValue(values.height),
    load_spec: stringValue(values.load_spec),
    feature_1: stringValue(values.feature_1),
    feature_2: stringValue(values.feature_2),
    feature_3: stringValue(values.feature_3),
    description: stringValue(values.description),
    status: enumValue(stringValue(values.status), '商品状态', ['on', 'off'], 'on'),
    is_recommended: boolInt(values.is_recommended, '推荐状态', 0),
    sort_order: numberValue(values.sort_order, '排序', 0),
    images
  }
}

function analyzeImportRows(rawRows) {
  const categories = categoryMap()
  const rows = rawRows.map(({ rowNumber, values }) => {
    const errors = []
    let product = null
    let existing = null

    try {
      product = importedProductInput(values, categories)
      if (!product.name) {
        errors.push('商品名称不能为空')
      }
      if (product.category_name && !categories.has(product.category_name)) {
        errors.push(`分类不存在：${product.category_name}`)
      }
      if (product.id) {
        try {
          existing = getProduct(Number(product.id))
        } catch {
          errors.push(`商品 ID 不存在：${product.id}`)
        }
      } else {
        existing = findProductByNameModel(product.name, product.model)
      }
    } catch (error) {
      errors.push(error.message)
    }

    return {
      rowNumber,
      action: errors.length ? 'error' : existing ? 'update' : 'create',
      product,
      existingId: existing?.id || null,
      errors
    }
  })

  return {
    rows,
    summary: {
      createCount: rows.filter((row) => row.action === 'create').length,
      updateCount: rows.filter((row) => row.action === 'update').length,
      errorCount: rows.filter((row) => row.action === 'error').length
    }
  }
}

productRoutes.post('/import/preview', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      throw httpError(400, 'VALIDATION_ERROR', '请上传 Excel 文件')
    }
    res.json(analyzeImportRows(await parseProductWorkbook(req.file.buffer)))
  } catch (error) {
    next(error)
  }
})

productRoutes.post('/import/commit', (req, res, next) => {
  try {
    const rows = Array.isArray(req.body?.rows) ? req.body.rows : []
    const overwrite = Boolean(req.body?.overwrite)
    const summary = { created: 0, updated: 0, skipped: 0, errors: 0 }

    for (const row of rows) {
      if (row.action === 'error' || row.errors?.length) {
        summary.errors += 1
        continue
      }

      if (row.action === 'update') {
        if (!overwrite) {
          summary.skipped += 1
          continue
        }
        updateProduct(Number(row.existingId), row.product)
        summary.updated += 1
        continue
      }

      createProduct(row.product)
      summary.created += 1
    }

    res.json({ summary })
  } catch (error) {
    next(error)
  }
})

productRoutes.post('/', (req, res, next) => {
  try {
    res.status(201).json({ product: createProduct(productInput(req.body)) })
  } catch (error) {
    next(error)
  }
})

productRoutes.get('/:id', (req, res, next) => {
  try {
    res.json({ product: getProduct(Number(req.params.id)) })
  } catch (error) {
    next(error)
  }
})

productRoutes.put('/:id', (req, res, next) => {
  try {
    res.json({ product: updateProduct(Number(req.params.id), productInput(req.body, { partial: true })) })
  } catch (error) {
    next(error)
  }
})

productRoutes.patch('/:id/status', (req, res, next) => {
  try {
    const status = enumValue(req.body?.status, '商品状态', ['on', 'off'], 'on')
    res.json({ product: updateProductStatus(Number(req.params.id), status) })
  } catch (error) {
    next(error)
  }
})

productRoutes.patch('/:id/recommended', (req, res, next) => {
  try {
    const isRecommended = boolInt(req.body?.is_recommended, '推荐状态', 0)
    res.json({ product: updateProductRecommended(Number(req.params.id), isRecommended) })
  } catch (error) {
    next(error)
  }
})

productRoutes.delete('/:id', (req, res, next) => {
  try {
    deleteProduct(Number(req.params.id))
    res.status(204).end()
  } catch (error) {
    next(error)
  }
})
