import { Router } from 'express'
import { requireAuth } from '../auth.js'
import {
  createCategory,
  deleteCategory,
  getCategory,
  listCategories,
  updateCategory
} from '../repositories/categoryRepository.js'
import { enumValue, numberValue, requireString } from '../validators.js'

export const categoryRoutes = Router()

categoryRoutes.use(requireAuth)

categoryRoutes.get('/', (_req, res) => {
  res.json({ categories: listCategories({ includeInactive: true }) })
})

categoryRoutes.post('/', (req, res, next) => {
  try {
    const category = createCategory({
      name: requireString(req.body?.name, '分类名称'),
      sort_order: numberValue(req.body?.sort_order, '排序', 0),
      status: enumValue(req.body?.status, '分类状态', ['active', 'inactive'], 'active')
    })
    res.status(201).json({ category })
  } catch (error) {
    next(error)
  }
})

categoryRoutes.get('/:id', (req, res, next) => {
  try {
    res.json({ category: getCategory(Number(req.params.id)) })
  } catch (error) {
    next(error)
  }
})

categoryRoutes.put('/:id', (req, res, next) => {
  try {
    const input = {}
    if (req.body?.name !== undefined) {
      input.name = requireString(req.body.name, '分类名称')
    }
    if (req.body?.sort_order !== undefined) {
      input.sort_order = numberValue(req.body.sort_order, '排序', 0)
    }
    if (req.body?.status !== undefined) {
      input.status = enumValue(req.body.status, '分类状态', ['active', 'inactive'], 'active')
    }
    res.json({ category: updateCategory(Number(req.params.id), input) })
  } catch (error) {
    next(error)
  }
})

categoryRoutes.delete('/:id', (req, res, next) => {
  try {
    res.json({ category: deleteCategory(Number(req.params.id)) })
  } catch (error) {
    next(error)
  }
})
