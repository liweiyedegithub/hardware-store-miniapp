import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const source = await readFile(resolve('src/services/catalog.js'), 'utf8')
const catalog = await import(`data:text/javascript;charset=utf-8,${encodeURIComponent(source)}`)
const {
  API_BASE_URL,
  buildCatalogViewModel,
  fetchCatalog,
  normalizeImageUrl,
  normalizeProduct
} = catalog

test('uses the local network ip as the miniapp API base url', () => {
  assert.equal(API_BASE_URL, 'http://192.168.0.152:3001')
})

test('normalizes backend upload paths into absolute image urls', () => {
  assert.equal(
    normalizeImageUrl('/uploads/a.png', 'http://localhost:3001'),
    'http://localhost:3001/uploads/a.png'
  )
  assert.equal(
    normalizeImageUrl('https://cdn.example.com/a.png', 'http://localhost:3001'),
    'https://cdn.example.com/a.png'
  )
  assert.equal(normalizeImageUrl('', 'http://localhost:3001'), '')
})

test('normalizes product display fields from the public API payload', () => {
  const product = normalizeProduct(
    {
      id: 1,
      name: '测试商品 1',
      category_id: 2,
      category_name: '索具配件',
      price: 18,
      unit: '件',
      model: '1',
      material: '塑料',
      icon_text: '五',
      images: ['/uploads/a.png']
    },
    'http://localhost:3001'
  )

  assert.equal(product.coverUrl, 'http://localhost:3001/uploads/a.png')
  assert.equal(product.priceText, '¥18/件')
  assert.equal(product.metaText, '型号 1 · 塑料')
  assert.equal(product.categoryName, '索具配件')
})

test('builds category and product view data from public API payloads', () => {
  const view = buildCatalogViewModel({
    categories: [{ id: 2, name: '索具配件', sort_order: 2 }],
    products: [{
      id: 1,
      name: '测试商品 1',
      category_id: 2,
      category_name: '索具配件',
      price: 18,
      unit: '件',
      model: '1',
      material: '塑料',
      images: ['/uploads/a.png']
    }],
    baseUrl: 'http://localhost:3001'
  })

  assert.equal(view.categories[0].id, 'all')
  assert.equal(view.categories[0].name, '全部')
  assert.equal(view.categories[1].name, '索具配件')
  assert.equal(view.products[0].coverUrl, 'http://localhost:3001/uploads/a.png')
  assert.equal(view.products[0].priceText, '¥18/件')
  assert.equal(view.products[0].metaText, '型号 1 · 塑料')
})

test('includes request url and timeout reason when catalog request fails', async () => {
  await assert.rejects(
    fetchCatalog({
      baseUrl: 'http://192.168.0.152:3001',
      request: () => Promise.reject({ errMsg: 'request:fail timeout' })
    }),
    /请求 http:\/\/192\.168\.0\.152:3001\/api\/public\/categories 失败：request:fail timeout/
  )
})

test('fetches catalog with callback-style wx.request', async () => {
  const responses = {
    'http://192.168.0.152:3001/api/public/categories': {
      categories: [{ id: 2, name: '索具配件', sort_order: 2 }]
    },
    'http://192.168.0.152:3001/api/public/products': {
      products: [{
        id: 1,
        name: '测试商品 1',
        category_id: 2,
        category_name: '索具配件',
        price: 18,
        unit: '件',
        images: ['/uploads/a.png']
      }]
    }
  }

  const catalog = await fetchCatalog({
    baseUrl: 'http://192.168.0.152:3001',
    request: ({ url, success }) => {
      success({
        statusCode: 200,
        data: responses[url]
      })
    }
  })

  assert.equal(catalog.categories[1].name, '索具配件')
  assert.equal(catalog.products[0].name, '测试商品 1')
  assert.equal(catalog.products[0].coverUrl, 'http://192.168.0.152:3001/uploads/a.png')
})

test('fetches catalog with the global wx.request runtime when no request is injected', async () => {
  const previousWx = globalThis.wx
  globalThis.wx = {
    request: ({ url, success }) => {
      success({
        statusCode: 200,
        data: url.endsWith('/categories')
          ? { categories: [{ id: 2, name: '索具配件', sort_order: 2 }] }
          : { products: [{ id: 1, name: '测试商品 1', category_id: 2, images: [] }] }
      })
    }
  }

  try {
    const catalog = await fetchCatalog({ baseUrl: 'http://192.168.0.152:3001' })

    assert.equal(catalog.categories[1].name, '索具配件')
    assert.equal(catalog.products[0].name, '测试商品 1')
  } finally {
    globalThis.wx = previousWx
  }
})
