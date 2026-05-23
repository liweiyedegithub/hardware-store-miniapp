/**
 * Local Storage Adapter
 *
 * 使用微信本地缓存存储商品数据，无需任何后端。
 * 当前项目的默认模式，保证现有逻辑完全不变。
 */
const LOCAL_KEY = "laowang_admin_products"
const ORDER_KEY = "laowang_orders"

function list() {
  const items = wx.getStorageSync(LOCAL_KEY) || []
  return Promise.resolve(items)
}

function get(id) {
  const items = wx.getStorageSync(LOCAL_KEY) || []
  const item = items.find((p) => p._id === id)
  return Promise.resolve(item || null)
}

function create(product) {
  const items = wx.getStorageSync(LOCAL_KEY) || []
  const _id = `local_${Date.now()}`
  const record = Object.assign({}, product, { _id })
  wx.setStorageSync(LOCAL_KEY, [record].concat(items))
  return Promise.resolve({ _id })
}

function update(id, product) {
  const items = wx.getStorageSync(LOCAL_KEY) || []
  const next = items.map((item) =>
    item._id === id ? Object.assign({}, item, product, { _id: id }) : item
  )
  wx.setStorageSync(LOCAL_KEY, next)
  return Promise.resolve({ _id: id })
}

function remove(id) {
  const items = wx.getStorageSync(LOCAL_KEY) || []
  wx.setStorageSync(
    LOCAL_KEY,
    items.filter((item) => item._id !== id)
  )
  return Promise.resolve()
}

function uploadImage(tempFilePath) {
  return Promise.resolve(tempFilePath)
}

/* ---------- 订单 ---------- */

function createOrder(order) {
  const orders = wx.getStorageSync(ORDER_KEY) || []
  const _id = `ord_${Date.now()}`
  wx.setStorageSync(ORDER_KEY, [Object.assign({}, order, { _id })].concat(orders))
  return Promise.resolve({ _id })
}

function listOrders() {
  const orders = wx.getStorageSync(ORDER_KEY) || []
  return Promise.resolve(orders)
}

function getStore() {
  const app = getApp()
  return Promise.resolve({
    shopName: app.globalData.shopName,
    phone: app.globalData.phone,
    wechat: app.globalData.wechat,
    address: app.globalData.address,
    pickupNotice: "已下单，请到店内提货。"
  })
}

module.exports = {
  list,
  get,
  create,
  update,
  remove,
  uploadImage,
  createOrder,
  listOrders,
  getStore
}
