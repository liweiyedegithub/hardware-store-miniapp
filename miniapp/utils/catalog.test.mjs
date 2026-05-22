import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)

test('catalog merges backend products from admin API with built-in products', async () => {
  const previousWx = globalThis.wx
  globalThis.wx = {
    request(options) {
      assert.equal(options.url, 'http://192.168.0.152:3001/api/public/products')
      options.success({
        statusCode: 200,
        data: {
          products: [{
            id: 1,
            name: '后台测试商品',
            category_name: '索具配件',
            price: 18,
            unit: '件',
            model: 'BG-1',
            icon_text: '后',
            brand_source: 'Web 管理后台',
            material: '合金钢',
            status: 'on',
            images: []
          }]
        }
      })
    }
  }

  try {
    const catalog = require('./catalog.js')
    const products = await catalog.listCatalog()

    assert.equal(products[0].name, '后台测试商品')
    assert.equal(products[0].category, '索具配件')
    assert.ok(products.some((product) => product.id === 'chain-hoist-1t'))
  } finally {
    globalThis.wx = previousWx
  }
})
