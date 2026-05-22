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
