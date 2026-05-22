const cloud = require("wx-server-sdk")

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const COLLECTION = "products"

// 开通云开发后，把你的管理员 openid 填到这里。
// 可在云开发控制台日志里查看 event.userInfo.openId，或临时打印 cloud.getWXContext().OPENID。
const ADMIN_OPENIDS = [
  "o6zAJs7mUWXtn8vlyYO4-srp0fWY"
]

function assertAdmin(openid) {
  if (!ADMIN_OPENIDS.includes(openid)) {
    throw new Error("NO_PERMISSION")
  }
}

exports.main = async (event) => {
  const wxContext = cloud.getWXContext()
  assertAdmin(wxContext.OPENID)

  const { action, id, product } = event

  if (action === "create") {
    return db.collection(COLLECTION).add({
      data: Object.assign({}, product, {
        createdBy: wxContext.OPENID
      })
    })
  }

  if (action === "update") {
    if (!id) throw new Error("MISSING_ID")
    return db.collection(COLLECTION).doc(id).update({
      data: product
    })
  }

  if (action === "delete") {
    if (!id) throw new Error("MISSING_ID")
    return db.collection(COLLECTION).doc(id).remove()
  }

  throw new Error("UNKNOWN_ACTION")
}
