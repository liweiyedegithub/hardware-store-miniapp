const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api'
const TOKEN_KEY = 'admin_auth_token'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
}

async function request(path, options = {}) {
  const token = getToken()
  const isFormData = options.body instanceof FormData
  const headers = {
    ...options.headers
  }

  if (!isFormData) {
    headers['Content-Type'] = headers['Content-Type'] || 'application/json'
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers
  })

  const contentType = response.headers.get('content-type') || ''
  const data = contentType.includes('application/json') ? await response.json() : null

  if (!response.ok) {
    const message = data?.error?.message || data?.message || `请求失败（${response.status}）`
    throw new Error(message)
  }

  return data
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

async function downloadRequest(path, filename) {
  const token = getToken()
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  })

  if (!response.ok) {
    throw new Error(`下载失败（${response.status}）`)
  }

  downloadBlob(await response.blob(), filename)
}

export async function login(credentials) {
  return request('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials)
  })
}

export async function getMe() {
  return request('/auth/me')
}

function jsonRequest(path, method, body) {
  return request(path, {
    method,
    body: JSON.stringify(body)
  })
}

function queryString(params = {}) {
  const searchParams = new URLSearchParams()

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, value)
    }
  }

  const query = searchParams.toString()
  return query ? `?${query}` : ''
}

export async function listCategories() {
  return request('/categories')
}

export async function saveCategory(category) {
  const { id, ...payload } = category
  return jsonRequest(id ? `/categories/${id}` : '/categories', id ? 'PUT' : 'POST', payload)
}

export async function listProducts(filters = {}) {
  return request(`/products${queryString(filters)}`)
}

export async function getProduct(id) {
  return request(`/products/${id}`)
}

export async function saveProduct(product) {
  const { id, ...payload } = product
  return jsonRequest(id ? `/products/${id}` : '/products', id ? 'PUT' : 'POST', payload)
}

export async function deleteProduct(id) {
  return request(`/products/${id}`, {
    method: 'DELETE'
  })
}

export async function updateProductStatus(id, status) {
  return jsonRequest(`/products/${id}/status`, 'PATCH', { status })
}

export async function updateProductRecommended(id, isRecommended) {
  return jsonRequest(`/products/${id}/recommended`, 'PATCH', {
    is_recommended: isRecommended
  })
}

export async function uploadImage(file, productId) {
  const formData = new FormData()
  formData.append('image', file)

  if (productId) {
    formData.append('product_id', productId)
  }

  return request('/uploads/images', {
    method: 'POST',
    body: formData
  })
}

export async function listOrders(filters = {}) {
  return request(`/orders${queryString(filters)}`)
}

export async function updateOrder(id, payload) {
  return jsonRequest(`/orders/${id}`, 'PATCH', payload)
}

export async function deleteOrder(id) {
  return request(`/orders/${id}`, {
    method: 'DELETE'
  })
}

export async function getStoreSettings() {
  return request('/settings/store')
}

export async function saveStoreSettings(store) {
  return jsonRequest('/settings/store', 'PUT', store)
}

export async function exportOrders(filters = {}) {
  return downloadRequest(`/orders/export${queryString(filters)}`, `orders-${new Date().toISOString().slice(0, 10)}.xlsx`)
}

export async function exportProducts() {
  return downloadRequest('/products/export', `products-${new Date().toISOString().slice(0, 10)}.xlsx`)
}

export async function downloadProductImportTemplate() {
  return downloadRequest('/products/import-template', 'products-import-template.xlsx')
}

export async function previewProductImport(file) {
  const formData = new FormData()
  formData.append('file', file)
  return request('/products/import/preview', {
    method: 'POST',
    body: formData
  })
}

export async function commitProductImport(rows, overwrite) {
  return jsonRequest('/products/import/commit', 'POST', {
    rows,
    overwrite
  })
}

export { API_BASE_URL }
