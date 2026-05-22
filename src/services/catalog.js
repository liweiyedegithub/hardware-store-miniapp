export const API_BASE_URL = 'http://192.168.0.152:3001'

function joinUrl(baseUrl, path) {
  return `${baseUrl.replace(/\/$/, '')}/${path.replace(/^\//, '')}`
}

function requestJson(path, { baseUrl = API_BASE_URL, request }) {
  if (typeof request !== 'function') {
    throw new Error('缺少小程序请求函数')
  }

  const url = joinUrl(baseUrl, path)

  return new Promise((resolve, reject) => {
    const task = request({
      url,
      method: 'GET',
      success: resolve,
      fail: reject
    })

    if (task && typeof task.then === 'function') {
      task.then(resolve).catch(reject)
    }
  }).then((response) => {
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw new Error(`请求 ${url} 失败：HTTP ${response.statusCode}`)
    }
    return response.data || {}
  }).catch((error) => {
    const reason = error?.errMsg || error?.message || String(error)
    throw new Error(`请求 ${url} 失败：${reason}`)
  })
}

export function normalizeImageUrl(url, baseUrl = API_BASE_URL) {
  if (!url) {
    return ''
  }
  if (/^https?:\/\//i.test(url)) {
    return url
  }
  return joinUrl(baseUrl, url)
}

function formatPrice(price, unit) {
  const amount = Number(price)
  const priceText = Number.isFinite(amount) ? amount.toString() : '0'
  return `¥${priceText}${unit ? `/${unit}` : ''}`
}

function buildMetaText(product) {
  return [
    product.model ? `型号 ${product.model}` : '',
    product.material || '',
    product.brand_source || ''
  ].filter(Boolean).join(' · ')
}

export function normalizeProduct(product, baseUrl = API_BASE_URL) {
  const images = Array.isArray(product?.images) ? product.images : []

  return {
    id: product?.id,
    name: product?.name || '未命名商品',
    categoryId: product?.category_id || null,
    categoryName: product?.category_name || '未分类',
    price: Number(product?.price) || 0,
    unit: product?.unit || '',
    iconText: product?.icon_text || '五',
    description: product?.description || '',
    featureList: [product?.feature_1, product?.feature_2, product?.feature_3].filter(Boolean),
    coverUrl: normalizeImageUrl(images[0] || '', baseUrl),
    priceText: formatPrice(product?.price, product?.unit),
    metaText: buildMetaText(product),
    raw: product
  }
}

export function buildCatalogViewModel({ categories = [], products = [], baseUrl = API_BASE_URL } = {}) {
  return {
    categories: [
      { id: 'all', name: '全部' },
      ...categories.map((category) => ({
        id: category.id,
        name: category.name,
        sortOrder: Number(category.sort_order) || 0
      }))
    ],
    products: products.map((product) => normalizeProduct(product, baseUrl))
  }
}

export async function fetchCatalog({ baseUrl = API_BASE_URL, request } = {}) {
  const runtimeRequest = request || ((options) => {
    if (typeof wx === 'undefined' || typeof wx.request !== 'function') {
      throw new Error('缺少小程序请求函数')
    }
    return wx.request(options)
  })

  const [categoryData, productData] = await Promise.all([
    requestJson('/api/public/categories', { baseUrl, request: runtimeRequest }),
    requestJson('/api/public/products', { baseUrl, request: runtimeRequest })
  ])

  return buildCatalogViewModel({
    categories: categoryData.categories || [],
    products: productData.products || [],
    baseUrl
  })
}
