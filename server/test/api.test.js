import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'

process.env.DATABASE_URL = path.join(
  fs.mkdtempSync(path.join(os.tmpdir(), 'hardware-store-api-test-')),
  'api.test.db'
)
process.env.JWT_SECRET = 'api-test-secret'
process.env.ADMIN_USERNAME = 'admin'
process.env.ADMIN_PASSWORD = 'admin123456-dev-only'

const { createApp } = await import('../src/app.js')
const { closeDb } = await import('../src/db.js')

async function request(server, method, url, body, token) {
  const headers = { 'content-type': 'application/json' }
  if (token) {
    headers.authorization = `Bearer ${token}`
  }

  const response = await fetch(`${server.baseUrl}${url}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  })
  const text = await response.text()
  return {
    status: response.status,
    body: text ? JSON.parse(text) : undefined
  }
}

test.after(() => closeDb())

test('admin catalog API supports auth, protected writes, and public on-product listing', async () => {
  const app = createApp()
  const listener = app.listen(0)
  const server = {
    baseUrl: `http://127.0.0.1:${listener.address().port}`
  }

  try {
    const failedLogin = await request(server, 'POST', '/api/auth/login', {
      username: 'admin',
      password: 'wrong-password'
    })
    assert.equal(failedLogin.status, 401)

    const login = await request(server, 'POST', '/api/auth/login', {
      username: 'admin',
      password: 'admin123456-dev-only'
    })
    assert.equal(login.status, 200)
    assert.equal(login.body.admin.username, 'admin')
    assert.equal(typeof login.body.token, 'string')

    const unauthenticatedCategory = await request(server, 'POST', '/api/categories', {
      name: '测试分类'
    })
    assert.equal(unauthenticatedCategory.status, 401)

    const category = await request(
      server,
      'POST',
      '/api/categories',
      { name: '测试分类' },
      login.body.token
    )
    assert.equal(category.status, 201)
    assert.equal(category.body.category.name, '测试分类')

    const draftProduct = await request(
      server,
      'POST',
      '/api/products',
      {
        name: '隐藏产品',
        category_id: category.body.category.id,
        status: 'off'
      },
      login.body.token
    )
    assert.equal(draftProduct.status, 201)

    const liveProduct = await request(
      server,
      'POST',
      '/api/products',
      {
        name: '公开产品',
        category_id: category.body.category.id,
        price: 12.5,
        images: ['https://example.test/product.png']
      },
      login.body.token
    )
    assert.equal(liveProduct.status, 201)
    assert.equal(liveProduct.body.product.status, 'on')
    assert.equal(liveProduct.body.product.category_name, '测试分类')
    assert.deepEqual(liveProduct.body.product.images, ['https://example.test/product.png'])

    const publicProducts = await request(server, 'GET', '/api/public/products')
    assert.equal(publicProducts.status, 200)
    assert.deepEqual(
      publicProducts.body.products.map((product) => product.name),
      ['公开产品']
    )

    const invalidImages = await request(
      server,
      'PUT',
      `/api/products/${liveProduct.body.product.id}`,
      { images: 'https://example.test/not-array.png' },
      login.body.token
    )
    assert.equal(invalidImages.status, 400)
    assert.equal(invalidImages.body.error.code, 'VALIDATION_ERROR')

    const afterInvalidImages = await request(
      server,
      'GET',
      `/api/products/${liveProduct.body.product.id}`,
      undefined,
      login.body.token
    )
    assert.deepEqual(afterInvalidImages.body.product.images, ['https://example.test/product.png'])

    const invalidCategory = await request(
      server,
      'POST',
      '/api/products',
      {
        name: '错误分类商品',
        category_id: 999999
      },
      login.body.token
    )
    assert.equal(invalidCategory.status, 404)
    assert.equal(invalidCategory.body.error.code, 'CATEGORY_NOT_FOUND')
  } finally {
    await new Promise((resolve) => listener.close(resolve))
  }
})

test('public orders and store settings are managed through admin APIs', async () => {
  const app = createApp()
  const listener = app.listen(0)
  const server = {
    baseUrl: `http://127.0.0.1:${listener.address().port}`
  }

  try {
    const login = await request(server, 'POST', '/api/auth/login', {
      username: 'admin',
      password: 'admin123456-dev-only'
    })
    const token = login.body.token

    const defaultStore = await request(server, 'GET', '/api/public/store')
    assert.equal(defaultStore.status, 200)
    assert.equal(defaultStore.body.store.shopName, '老王起重')

    const savedStore = await request(
      server,
      'PUT',
      '/api/settings/store',
      {
        shopName: '老王起重旗舰店',
        phone: '13900001111',
        wechat: 'laowang-shop',
        address: '五金机电市场 B 区 8 号',
        pickupNotice: '下单后请等待店主确认库存。'
      },
      token
    )
    assert.equal(savedStore.status, 200)
    assert.equal(savedStore.body.store.phone, '13900001111')

    const publicStore = await request(server, 'GET', '/api/public/store')
    assert.equal(publicStore.body.store.shopName, '老王起重旗舰店')
    assert.equal(publicStore.body.store.pickupNotice, '下单后请等待店主确认库存。')

    const createdOrder = await request(server, 'POST', '/api/public/orders', {
      items: [
        {
          id: 'chain-hoist-1t',
          name: '手拉葫芦 1 吨',
          model: 'HSZ-1T',
          price: 268,
          unit: '台',
          quantity: 2,
          subtotal: 536
        }
      ],
      total: 536,
      count: 2,
      contact: {
        name: '李老板',
        phone: '13812345678'
      }
    })
    assert.equal(createdOrder.status, 201)
    assert.equal(createdOrder.body.order.status, 'new')
    assert.equal(createdOrder.body.order._id, String(createdOrder.body.order.id))

    const publicOrders = await request(server, 'GET', '/api/public/orders?q=13812345678')
    assert.equal(publicOrders.status, 200)
    assert.equal(publicOrders.body.orders.length, 1)
    assert.equal(publicOrders.body.orders[0].contact.phone, '13812345678')

    const searchedOrders = await request(server, 'GET', '/api/orders?q=李老板', undefined, token)
    assert.equal(searchedOrders.status, 200)
    assert.equal(searchedOrders.body.orders.length, 1)
    assert.equal(searchedOrders.body.orders[0].contact.name, '李老板')
    assert.equal(searchedOrders.body.orders[0].items[0].name, '手拉葫芦 1 吨')

    const updatedOrder = await request(
      server,
      'PATCH',
      `/api/orders/${createdOrder.body.order.id}`,
      {
        status: 'confirmed',
        admin_note: '已电话确认'
      },
      token
    )
    assert.equal(updatedOrder.status, 200)
    assert.equal(updatedOrder.body.order.status, 'confirmed')
    assert.equal(updatedOrder.body.order.admin_note, '已电话确认')

    const unauthenticatedDelete = await request(
      server,
      'DELETE',
      `/api/orders/${createdOrder.body.order.id}`
    )
    assert.equal(unauthenticatedDelete.status, 401)

    const deletedOrder = await request(
      server,
      'DELETE',
      `/api/orders/${createdOrder.body.order.id}`,
      undefined,
      token
    )
    assert.equal(deletedOrder.status, 204)

    const afterDelete = await request(server, 'GET', '/api/orders', undefined, token)
    assert.deepEqual(afterDelete.body.orders, [])
  } finally {
    await new Promise((resolve) => listener.close(resolve))
  }
})
