const { categories } = require("../../data/products")
const api = require("../../utils/api/index")
const {
  hasCloud,
  listProducts,
  saveProduct,
  deleteProduct,
  uploadImage
} = require("../../utils/productStore")

const editableCategories = categories.filter((item) => item !== "全部")

function emptyForm() {
  return {
    name: "",
    category: editableCategories[0],
    price: "",
    unit: "件",
    sales: 0,
    model: "",
    icon: "五",
    brandSource: "",
    material: "",
    length: "",
    width: "",
    height: "",
    load: "",
    feature1: "",
    feature2: "",
    feature3: "",
    description: "",
    status: "on",
    isRecommended: true,
    images: []
  }
}

function productToForm(product) {
  return {
    name: product.name || "",
    category: product.category || editableCategories[0],
    price: product.price || "",
    unit: product.unit || "件",
    sales: product.sales || 0,
    model: product.model || "",
    icon: product.icon || "五",
    brandSource: product.brandSource || "",
    material: product.material || "",
    length: product.spec && product.spec.length || "",
    width: product.spec && product.spec.width || "",
    height: product.spec && product.spec.height || "",
    load: product.load || "",
    feature1: product.features && product.features[0] || "",
    feature2: product.features && product.features[1] || "",
    feature3: product.features && product.features[2] || "",
    description: product.description || "",
    status: product.status || "on",
    isRecommended: Boolean(product.isRecommended),
    images: product.images || [],
    createdAt: product.createdAt
  }
}

Page({
  data: {
    cloudReady: false,
    categories: editableCategories,
    statusOptions: ["on", "off"],
    categoryIndex: 0,
    statusIndex: 0,
    form: emptyForm(),
    editingId: "",
    products: [],
    loading: false
  },

  onLoad() {
    this.setData({
      cloudReady: hasCloud(),
      apiMode: api.mode
    })
    this.refresh()
  },

  refresh() {
    this.setData({ loading: true })
    listProducts()
      .then((products) => {
        this.setData({
          products,
          loading: false
        })
      })
      .catch(() => {
        this.setData({ loading: false })
        wx.showToast({
          title: "读取失败",
          icon: "none"
        })
      })
  },

  bindInput(event) {
    const field = event.currentTarget.dataset.field
    this.setData({
      [`form.${field}`]: event.detail.value
    })
  },

  bindCategory(event) {
    const categoryIndex = Number(event.detail.value)
    this.setData({
      categoryIndex,
      "form.category": this.data.categories[categoryIndex]
    })
  },

  bindStatus(event) {
    const statusIndex = Number(event.detail.value)
    this.setData({
      statusIndex,
      "form.status": this.data.statusOptions[statusIndex]
    })
  },

  toggleRecommended(event) {
    this.setData({
      "form.isRecommended": event.detail.value
    })
  },

  chooseImage() {
    wx.chooseMedia({
      count: 6,
      mediaType: ["image"],
      sourceType: ["album", "camera"],
      success: (res) => {
        wx.showLoading({ title: "处理中" })
        const tasks = res.tempFiles.map((file) => uploadImage(file.tempFilePath))
        Promise.all(tasks)
          .then((images) => {
            this.setData({
              "form.images": this.data.form.images.concat(images)
            })
          })
          .finally(() => wx.hideLoading())
      }
    })
  },

  removeImage(event) {
    const index = event.currentTarget.dataset.index
    const images = this.data.form.images.filter((_, itemIndex) => itemIndex !== index)
    this.setData({
      "form.images": images
    })
  },

  editProduct(event) {
    const id = event.currentTarget.dataset.id
    const product = this.data.products.find((item) => item._id === id)
    if (!product) return

    this.setData({
      editingId: id,
      form: productToForm(product),
      categoryIndex: Math.max(0, this.data.categories.indexOf(product.category)),
      statusIndex: product.status === "off" ? 1 : 0
    })
    wx.pageScrollTo({
      scrollTop: 0,
      duration: 240
    })
  },

  resetForm() {
    this.setData({
      editingId: "",
      form: emptyForm(),
      categoryIndex: 0,
      statusIndex: 0
    })
  },

  save() {
    const { form, editingId } = this.data
    if (!form.name || !form.price || !form.model) {
      wx.showToast({
        title: "请填写名称、价格、型号",
        icon: "none"
      })
      return
    }

    wx.showLoading({ title: "保存中" })
    saveProduct(editingId, form)
      .then(() => {
        wx.showToast({
          title: "已保存",
          icon: "success"
        })
        this.resetForm()
        this.refresh()
      })
      .catch(() => {
        wx.showToast({
          title: "保存失败",
          icon: "none"
        })
      })
      .finally(() => wx.hideLoading())
  },

  deleteProduct(event) {
    const id = event.currentTarget.dataset.id
    wx.showModal({
      title: "删除商品",
      content: "确定删除这个商品吗？",
      confirmText: "删除",
      confirmColor: "#c25a00",
      success: (res) => {
        if (!res.confirm) return
        deleteProduct(id).then(() => {
          wx.showToast({
            title: "已删除",
            icon: "success"
          })
          this.refresh()
        })
      }
    })
  }
})
