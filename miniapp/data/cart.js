const CART_KEY = "laowang_lifting_cart"

function readCart() {
  return wx.getStorageSync(CART_KEY) || []
}

function writeCart(cart) {
  wx.setStorageSync(CART_KEY, cart)
}

function addToCart(product, quantity = 1) {
  const cart = readCart()
  const index = cart.findIndex((item) => item.id === product.id)
  if (index >= 0) {
    cart[index].quantity += quantity
  } else {
    cart.push({
      id: product.id,
      quantity,
      checked: true
    })
  }
  writeCart(cart)
  return cart
}

function updateQuantity(id, quantity) {
  const cart = readCart().map((item) => {
    if (item.id === id) {
      return Object.assign({}, item, {
        quantity: Math.max(1, quantity)
      })
    }
    return item
  })
  writeCart(cart)
  return cart
}

function toggleChecked(id) {
  const cart = readCart().map((item) => {
    if (item.id === id) {
      return Object.assign({}, item, {
        checked: !item.checked
      })
    }
    return item
  })
  writeCart(cart)
  return cart
}

function removeItem(id) {
  const cart = readCart().filter((item) => item.id !== id)
  writeCart(cart)
  return cart
}

module.exports = {
  readCart,
  writeCart,
  addToCart,
  updateQuantity,
  toggleChecked,
  removeItem
}
