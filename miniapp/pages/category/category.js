const { categories, searchCatalog } = require("../../utils/catalog")

Page({
  data: {
    categories,
    activeCategory: "全部",
    keyword: "",
    products: []
  },

  onShow() {
    const cached = wx.getStorageSync("laowang_active_category") || this.data.activeCategory
    wx.removeStorageSync("laowang_active_category")
    this.setData({
      activeCategory: cached
    })
    this.refresh()
  },

  refresh() {
    searchCatalog(this.data.keyword, this.data.activeCategory).then((products) => {
      this.setData({ products })
    })
  },

  switchCategory(event) {
    const activeCategory = event.currentTarget.dataset.category
    this.setData({
      activeCategory
    })
    this.refresh()
  },

  onSearchInput(event) {
    const keyword = event.detail.value
    this.setData({
      keyword
    })
    this.refresh()
  },

  goDetail(event) {
    wx.navigateTo({
      url: `/pages/detail/detail?id=${event.currentTarget.dataset.id}`
    })
  }
})
