import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'

const testDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hardware-store-upload-test-'))
const uploadDir = path.join(testDir, 'uploads')

process.env.DATABASE_URL = path.join(testDir, 'upload.test.db')
process.env.UPLOAD_DIR = uploadDir
process.env.JWT_SECRET = 'upload-test-secret'
process.env.ADMIN_USERNAME = 'admin'
process.env.ADMIN_PASSWORD = 'admin123456-dev-only'

const { createApp } = await import('../src/app.js')
const { closeDb, getDb } = await import('../src/db.js')

const jpegBytes = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0xff, 0xd9])

async function jsonRequest(server, method, url, body, token) {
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

async function multipartRequest(server, body, token) {
  const headers = {}
  if (token) {
    headers.authorization = `Bearer ${token}`
  }
  const response = await fetch(`${server.baseUrl}/api/uploads/images`, {
    method: 'POST',
    headers,
    body
  })
  const text = await response.text()
  return {
    status: response.status,
    body: text ? JSON.parse(text) : undefined
  }
}

async function login(server) {
  const response = await jsonRequest(server, 'POST', '/api/auth/login', {
    username: 'admin',
    password: 'admin123456-dev-only'
  })
  assert.equal(response.status, 200)
  return response.body.token
}

function imageForm(bytes = jpegBytes, filename = 'sample.jpg') {
  const form = new FormData()
  form.append('image', new Blob([bytes], { type: 'image/jpeg' }), filename)
  form.append('sort_order', '7')
  return form
}

function uploadPath(url) {
  return path.join(uploadDir, path.basename(url))
}

test.after(() => {
  closeDb()
  fs.rmSync(testDir, { recursive: true, force: true })
})

test('admin can upload and delete a local product image', async () => {
  const app = createApp()
  const listener = app.listen(0)
  const server = {
    baseUrl: `http://127.0.0.1:${listener.address().port}`
  }

  try {
    const token = await login(server)
    const uploadResponse = await multipartRequest(server, imageForm(), token)

    assert.equal(uploadResponse.status, 200)
    assert.equal(typeof uploadResponse.body.image.id, 'number')
    assert.match(uploadResponse.body.image.url, /^\/uploads\/.+\.jpg$/)

    const uploadedPath = uploadPath(uploadResponse.body.image.url)
    assert.equal(fs.existsSync(uploadedPath), true)

    const row = getDb().prepare('SELECT * FROM product_images WHERE id = ?').get(uploadResponse.body.image.id)
    assert.equal(row.url, uploadResponse.body.image.url)
    assert.equal(row.product_id, null)
    assert.equal(row.sort_order, 7)

    const deleteResponse = await fetch(`${server.baseUrl}/api/uploads/images/${uploadResponse.body.image.id}`, {
      method: 'DELETE',
      headers: {
        authorization: `Bearer ${token}`
      }
    })

    assert.equal(deleteResponse.status, 204)
    assert.equal(fs.existsSync(uploadedPath), false)
    const deletedRow = getDb().prepare('SELECT id FROM product_images WHERE id = ?').get(uploadResponse.body.image.id)
    assert.equal(deletedRow, undefined)
  } finally {
    await new Promise((resolve) => listener.close(resolve))
  }
})

test('upload API rejects unauthenticated and invalid image uploads without orphan files', async () => {
  const app = createApp()
  const listener = app.listen(0)
  const server = {
    baseUrl: `http://127.0.0.1:${listener.address().port}`
  }

  try {
    const unauthenticated = await multipartRequest(server, imageForm())
    assert.equal(unauthenticated.status, 401)

    const token = await login(server)
    const beforeFiles = fs.existsSync(uploadDir) ? fs.readdirSync(uploadDir).length : 0

    const invalidContent = await multipartRequest(server, imageForm(Buffer.from('<script></script>'), 'bad.html'), token)
    assert.equal(invalidContent.status, 400)
    assert.equal(invalidContent.body.error.code, 'VALIDATION_ERROR')
    const afterInvalidFiles = fs.existsSync(uploadDir) ? fs.readdirSync(uploadDir).length : 0
    assert.equal(afterInvalidFiles, beforeFiles)

    const invalidProductForm = imageForm()
    invalidProductForm.append('product_id', '999999')
    const invalidProduct = await multipartRequest(server, invalidProductForm, token)
    assert.equal(invalidProduct.status, 404)
    assert.equal(invalidProduct.body.error.code, 'PRODUCT_NOT_FOUND')
    const afterInvalidProductFiles = fs.existsSync(uploadDir) ? fs.readdirSync(uploadDir).length : 0
    assert.equal(afterInvalidProductFiles, beforeFiles)
  } finally {
    await new Promise((resolve) => listener.close(resolve))
  }
})

test('upload API maps oversized images to 413', async () => {
  const app = createApp()
  const listener = app.listen(0)
  const server = {
    baseUrl: `http://127.0.0.1:${listener.address().port}`
  }

  try {
    const token = await login(server)
    const tooLarge = Buffer.concat([jpegBytes, Buffer.alloc(5 * 1024 * 1024)])
    const response = await multipartRequest(server, imageForm(tooLarge), token)
    assert.equal(response.status, 413)
    assert.equal(response.body.error.code, 'LIMIT_FILE_SIZE')
  } finally {
    await new Promise((resolve) => listener.close(resolve))
  }
})
