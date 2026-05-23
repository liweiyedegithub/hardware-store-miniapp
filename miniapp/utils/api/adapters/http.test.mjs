import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const http = require('./http.js')
const config = require('../config.js')

test('maps public backend products into miniapp product records', async () => {
  const previousWx = globalThis.wx
  globalThis.wx = {
    request(options) {
      assert.equal(options.url, 'http://192.168.0.152:3001/api/public/products')
      options.success({
        statusCode: 200,
        data: {
          products: [{
            id: 1,
            name: '测试商品 1',
            category_name: '索具配件',
            price: 18,
            unit: '件',
            model: '1',
            icon_text: '五',
            brand_source: '公牛',
            material: '塑料',
            length: '15',
            width: '15',
            height: '15',
            load_spec: '承重 1T',
            feature_1: '现货',
            feature_2: '',
            feature_3: '耐用',
            description: '测试商品',
            status: 'on',
            is_recommended: 1,
            images: ['/uploads/a.png'],
            created_at: '2026-05-22T04:06:40.071Z',
            updated_at: '2026-05-22T07:34:59.638Z'
          }]
        }
      })
    }
  }

  try {
    const products = await http.list()

    assert.equal(products.length, 1)
    assert.deepEqual(products[0], {
      id: '1',
      _id: '1',
      name: '测试商品 1',
      category: '索具配件',
      price: 18,
      unit: '件',
      sales: 0,
      model: '1',
      icon: '五',
      brandSource: '公牛',
      material: '塑料',
      spec: { length: '15', width: '15', height: '15' },
      load: '承重 1T',
      features: ['现货', '耐用'],
      description: '测试商品',
      status: 'on',
      isRecommended: true,
      images: ['http://192.168.0.152:3001/uploads/a.png'],
      createdAt: Date.parse('2026-05-22T04:06:40.071Z'),
      updatedAt: Date.parse('2026-05-22T07:34:59.638Z')
    })
  } finally {
    globalThis.wx = previousWx
  }
})

test('tries fallback base URLs when the primary local API address fails', async () => {
  const previousWx = globalThis.wx
  const previousBaseURLs = config.http.baseURLs
  const previousBaseURL = config.http.baseURL
  const requestedUrls = []

  config.http.baseURL = 'http://192.168.0.152:3001/api/public'
  config.http.baseURLs = [
    'http://192.168.0.152:3001/api/public',
    'http://127.0.0.1:3001/api/public'
  ]

  globalThis.wx = {
    request(options) {
      requestedUrls.push(options.url)
      if (requestedUrls.length === 1) {
        options.fail({ errMsg: 'request:fail timeout' })
        return
      }

      options.success({
        statusCode: 200,
        data: {
          products: [{
            id: 2,
            name: '备用地址商品',
            category_name: '五金工具',
            price: 9
          }]
        }
      })
    }
  }

  try {
    const products = await http.list()

    assert.deepEqual(requestedUrls, [
      'http://192.168.0.152:3001/api/public/products',
      'http://127.0.0.1:3001/api/public/products'
    ])
    assert.equal(products[0].name, '备用地址商品')
  } finally {
    globalThis.wx = previousWx
    config.http.baseURL = previousBaseURL
    config.http.baseURLs = previousBaseURLs
  }
})

test('creates orders and reads store settings from the public backend', async () => {
  const previousWx = globalThis.wx
  const calls = []

  globalThis.wx = {
    request(options) {
      calls.push({
        url: options.url,
        method: options.method || 'GET',
        data: options.data
      })

      if (options.url.endsWith('/orders')) {
        options.success({
          statusCode: 201,
          data: {
            order: {
              id: 9,
              _id: '9',
              status: 'new',
              items: options.data.items,
              total: options.data.total,
              count: options.data.count,
              contact: options.data.contact,
              createdAt: 1779500000000
            }
          }
        })
        return
      }

      if (options.url.endsWith('/store')) {
        options.success({
          statusCode: 200,
          data: {
            store: {
              shopName: '老王起重旗舰店',
              phone: '13900001111',
              wechat: 'laowang-shop',
              address: '五金机电市场 B 区 8 号',
              pickupNotice: '下单后请等待店主确认库存。'
            }
          }
        })
        return
      }

      if (options.url.endsWith('/orders?q=13812345678')) {
        options.success({
          statusCode: 200,
          data: {
            orders: [{
              id: 9,
              _id: '9',
              status: 'new',
              items: [{ id: 'p1', name: '测试商品', quantity: 1 }],
              total: 18,
              count: 1,
              contact: { name: '李老板', phone: '13812345678' },
              createdAt: 1779500000000
            }]
          }
        })
        return
      }

      options.fail({ errMsg: 'unexpected request' })
    }
  }

  try {
    const order = await http.createOrder({
      items: [{ id: 'p1', name: '测试商品', quantity: 1 }],
      total: 18,
      count: 1,
      contact: { name: '李老板', phone: '13812345678' }
    })
    const store = await http.getStore()
    const orders = await http.listOrders({ phone: '13812345678' })

    assert.equal(order._id, '9')
    assert.equal(order.status, 'new')
    assert.equal(store.shopName, '老王起重旗舰店')
    assert.equal(orders[0].contact.phone, '13812345678')
    assert.equal(calls[0].method, 'POST')
    assert.equal(calls[0].url, 'http://192.168.0.152:3001/api/public/orders')
    assert.equal(calls[1].url, 'http://192.168.0.152:3001/api/public/store')
    assert.equal(calls[2].url, 'http://192.168.0.152:3001/api/public/orders?q=13812345678')
  } finally {
    globalThis.wx = previousWx
  }
})
