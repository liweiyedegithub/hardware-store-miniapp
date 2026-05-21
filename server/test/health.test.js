import assert from 'node:assert/strict'
import test from 'node:test'
import { createApp } from '../src/app.js'
import { closeDb } from '../src/db.js'

test.after(() => closeDb())

test('GET /api/health returns ok', async () => {
  const app = createApp()
  const server = app.listen(0)
  const port = server.address().port
  const response = await fetch(`http://127.0.0.1:${port}/api/health`)
  const body = await response.json()
  server.close()

  assert.equal(response.status, 200)
  assert.equal(body.ok, true)
})
