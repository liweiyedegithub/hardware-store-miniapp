import { Router } from 'express'
import { listCategories } from '../repositories/categoryRepository.js'
import { createOrder, listOrders } from '../repositories/orderRepository.js'
import { getProduct, listPublicProducts } from '../repositories/productRepository.js'
import { getStoreSettings } from '../repositories/storeRepository.js'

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

publicRoutes.get('/store', (_req, res) => {
  res.json({ store: getStoreSettings() })
})

publicRoutes.post('/orders', (req, res, next) => {
  try {
    res.status(201).json({ order: createOrder(req.body) })
  } catch (error) {
    next(error)
  }
})

publicRoutes.get('/orders', (req, res) => {
  res.json({
    orders: listOrders({
      q: req.query.q
    })
  })
})
