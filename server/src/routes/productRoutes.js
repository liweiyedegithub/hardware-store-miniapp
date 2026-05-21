import { Router } from 'express'
import { requireAuth } from '../auth.js'
import {
  createProduct,
  deleteProduct,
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

export const productRoutes = Router()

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
