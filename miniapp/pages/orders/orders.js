const { listOrders, getStoreInfo, loadStoreInfo } = require("../../data/order")

function formatTime(ts) {
  const d = new Date(ts)
  const pad = (n) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

Page({
  data: {
    orders: [],
    expandedId: "",
    store: {}
  },

  onLoad() {
    this.setData({ store: getStoreInfo() })
    loadStoreInfo().then((store) => this.setData({ store }))
  },

  onShow() {
    listOrders().then((orders) => {
      this.setData({
        orders: orders.map((o) =>
          Object.assign({}, o, { createdAt: formatTime(o.createdAt) })
        )
      })
    })
  },

  toggleExpand(event) {
    const id = event.currentTarget.dataset.id
    this.setData({
      expandedId: this.data.expandedId === id ? "" : id
    })
  },

  goContact() {
    wx.switchTab({ url: "/pages/contact/contact" })
  }
})
