const { categories, listCatalog, searchCatalog } = require("../../utils/catalog")

Page({
  data: {
    keyword: "",
    categories: categories.slice(1),
    products: [],
    allProducts: [],
    hotProducts: [],
    adminTapCount: 0
  },

  onShow() {
    this.loadProducts()
  },

  loadProducts() {
    listCatalog().then((products) => {
      this.setData({
        allProducts: products,
        products: products.slice(0, 6),
        hotProducts: products.slice(0, 4)
      })
    })
  },

  onSearchInput(event) {
    const keyword = event.detail.value
    searchCatalog(keyword).then((products) => {
      this.setData({
        keyword,
        products: products.slice(0, 8)
      })
    })
  },

  clearSearch() {
    this.setData({
      keyword: "",
      products: this.data.allProducts.slice(0, 6)
    })
  },

  goCategory(event) {
    const category = event.currentTarget.dataset.category
    wx.setStorageSync("laowang_active_category", category)
    wx.switchTab({
      url: "/pages/category/category"
    })
  },

  goDetail(event) {
    wx.navigateTo({
      url: `/pages/detail/detail?id=${event.currentTarget.dataset.id}`
    })
  },

  goCart() {
    wx.switchTab({
      url: "/pages/cart/cart"
    })
  },

  openAdmin() {
    const adminTapCount = this.data.adminTapCount + 1
    if (adminTapCount >= 5) {
      this.setData({ adminTapCount: 0 })
      wx.navigateTo({
        url: "/pages/admin/admin"
      })
      return
    }

    this.setData({ adminTapCount })
    clearTimeout(this.adminTimer)
    this.adminTimer = setTimeout(() => {
      this.setData({ adminTapCount: 0 })
    }, 1600)
  }
})
