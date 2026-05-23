import { Router } from 'express'
import { requireAuth } from '../auth.js'
import { createOrderWorkbook, sendWorkbook, workbookBuffer } from '../excel.js'
import { createOrder, deleteOrder, getOrder, listOrders, updateOrder } from '../repositories/orderRepository.js'
import { enumValue, optionalString } from '../validators.js'

export const orderRoutes = Router()

const orderStatuses = ['new', 'confirmed', 'completed', 'cancelled']

function orderUpdateInput(body) {
  return {
    status: enumValue(body?.status, '订单状态', orderStatuses, 'new'),
    admin_note: optionalString(body?.admin_note, '订单备注', '')
  }
}

orderRoutes.use(requireAuth)

orderRoutes.get('/', (req, res) => {
  res.json({
    orders: listOrders({
      q: req.query.q,
      status: req.query.status
    })
  })
})

orderRoutes.get('/export', async (req, res, next) => {
  try {
    const orders = listOrders({
      q: req.query.q,
      status: req.query.status
    })
    const buffer = await workbookBuffer(createOrderWorkbook(orders))
    sendWorkbook(res, `orders-${new Date().toISOString().slice(0, 10)}.xlsx`, buffer)
  } catch (error) {
    next(error)
  }
})

orderRoutes.get('/:id', (req, res, next) => {
  try {
    res.json({ order: getOrder(Number(req.params.id)) })
  } catch (error) {
    next(error)
  }
})

orderRoutes.patch('/:id', (req, res, next) => {
  try {
    res.json({ order: updateOrder(Number(req.params.id), orderUpdateInput(req.body)) })
  } catch (error) {
    next(error)
  }
})

orderRoutes.delete('/:id', (req, res, next) => {
  try {
    deleteOrder(Number(req.params.id))
    res.status(204).end()
  } catch (error) {
    next(error)
  }
})

export function createPublicOrder(body) {
  return createOrder(body)
}
