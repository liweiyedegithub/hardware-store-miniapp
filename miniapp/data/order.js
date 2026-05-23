/**
 * Order Data Module
 *
 * 订单持久化 + 下单频率限制。
 * 下单后提示「已下单，请到店内提货」并附带店铺地址。
 */
const api = require("../utils/api/index")

const ORDER_COOLDOWN_MS = 10 * 60 * 1000
const LAST_ORDER_KEY = "laowang_last_order_time"
const CONTACT_KEY = "laowang_order_contact"
const defaultStore = {
  shopName: "老王起重",
  phone: "13800000000",
  wechat: "laowang-qizhong",
  address: "五金机电市场 A 区 18 号",
  pickupNotice: "已下单，请到店内提货。"
}

function normalizeOrder(raw) {
  return {
    _id: raw._id,
    items: raw.items || [],
    total: raw.total || 0,
    count: raw.count || 0,
    contact: raw.contact || { name: "", phone: "" },
    createdAt: raw.createdAt || Date.now()
  }
}

/**
 * 检查是否在 10 分钟限频期内
 */
function isInCooldown() {
  const lastTime = wx.getStorageSync(LAST_ORDER_KEY) || 0
  return Date.now() - lastTime < ORDER_COOLDOWN_MS
}

/**
 * 剩余冷却秒数
 */
function cooldownRemaining() {
  const lastTime = wx.getStorageSync(LAST_ORDER_KEY) || 0
  const remaining = Math.ceil((ORDER_COOLDOWN_MS - (Date.now() - lastTime)) / 1000)
  return Math.max(0, remaining)
}

/**
 * 创建订单，返回 { success, order, blocked }
 */
function createOrder(items, total, count, contact) {
  if (isInCooldown()) {
    return Promise.resolve({ success: false, blocked: true, remaining: cooldownRemaining() })
  }

  const order = {
    items: items.map((item) => ({
      id: item.id,
      name: item.name,
      model: item.model,
      price: item.price,
      unit: item.unit,
      quantity: item.quantity,
      subtotal: item.subtotal
    })),
    total,
    count,
    contact: Object.assign({}, contact),
    createdAt: Date.now()
  }

  return api.createOrder(order).then((res) => {
    wx.setStorageSync(LAST_ORDER_KEY, Date.now())
    if (contact.name || contact.phone) {
      wx.setStorageSync(CONTACT_KEY, contact)
    }
    return { success: true, order: normalizeOrder(Object.assign({}, order, { _id: res._id })) }
  })
}

function listOrders() {
  const contact = getSavedContact()
  return api.listOrders({ phone: contact.phone }).then((items) => items.map(normalizeOrder))
}

function getStoreInfo() {
  return Object.assign({}, defaultStore)
}

function loadStoreInfo() {
  return api
    .getStore()
    .then((store) => Object.assign({}, defaultStore, store))
    .catch(() => Object.assign({}, defaultStore))
}

function getSavedContact() {
  return wx.getStorageSync(CONTACT_KEY) || { name: "", phone: "" }
}

/**
 * 发送订阅消息通知店主（方案 A）
 * 需要店主先通过 contact 页面订阅
 */
function sendSubscribeMessage(orderId) {
  const app = getApp()
  const tmplId = app.globalData.orderNotifyTmplId
  if (!tmplId || tmplId === "YOUR_TMPL_ID") return Promise.resolve()

  return new Promise((resolve) => {
    wx.requestSubscribeMessage({
      tmplIds: [tmplId],
      success() {
        wx.cloud
          .callFunction({
            name: "orderNotify",
            data: { orderId }
          })
          .then(resolve)
          .catch(resolve)
      },
      fail: resolve
    })
  })
}

module.exports = {
  ORDER_COOLDOWN_MS,
  isInCooldown,
  cooldownRemaining,
  createOrder,
  listOrders,
  getStoreInfo,
  loadStoreInfo,
  getSavedContact,
  sendSubscribeMessage
}
