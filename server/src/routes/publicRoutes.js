import { Router } from 'express'
import { listCategories } from '../repositories/categoryRepository.js'
import { getProduct, listPublicProducts } from '../repositories/productRepository.js'

export const publicRoutes = Router()

publicRoutes.get('/categories', (_req, res) => {
  res.json({ categories: listCategories({ includeInactive: false }) })
})

publicRoutes.get('/products', (_req, res) => {
  res.json({ products: listPublicProducts() })
})

publicRoutes.get('/products/:id', (req, res, next) => {
  try {
    res.json({ product: getProduct(Number(req.params.id), true) })
  } catch (error) {
    next(error)
  }
})

publicRoutes.get('/recommended-products', (_req, res) => {
  res.json({ products: listPublicProducts({ recommended: true }) })
})
