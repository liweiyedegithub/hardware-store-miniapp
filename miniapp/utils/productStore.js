const api = require("./api/index")

/**
 * 检查是否连接了后端（云开发或自建服务器）
 * 供 admin 页面显示连接状态
 */
function hasCloud() {
  return api.mode === "cloud" || api.mode === "http"
}

/**
 * 表单数据 → Product 对象规范化
 */
function normalizeProduct(form) {
  const now = Date.now()
  return {
    name: form.name || "",
    category: form.category || "起重吊装",
    price: Number(form.price || 0),
    unit: form.unit || "件",
    sales: Number(form.sales || 0),
    model: form.model || "",
    icon: form.icon || "五",
    brandSource: form.brandSource || "",
    material: form.material || "",
    spec: {
      length: form.length || "",
      width: form.width || "",
      height: form.height || ""
    },
    load: form.load || "",
    features: [form.feature1, form.feature2, form.feature3].filter(Boolean),
    description: form.description || "",
    status: form.status || "on",
    isRecommended: Boolean(form.isRecommended),
    images: form.images || [],
    updatedAt: now,
    createdAt: form.createdAt || now
  }
}

function listProducts() {
  return api.listProducts()
}

function saveProduct(id, form) {
  const product = normalizeProduct(form)
  return api.saveProduct(id, product)
}

function deleteProduct(id) {
  return api.deleteProduct(id)
}

function uploadImage(tempFilePath) {
  return api.uploadImage(tempFilePath)
}

module.exports = {
  hasCloud,
  normalizeProduct,
  listProducts,
  saveProduct,
  deleteProduct,
  uploadImage
}
