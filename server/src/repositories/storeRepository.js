import { getDb } from '../db.js'

function toStore(row) {
  return {
    shopName: row.shop_name,
    phone: row.phone,
    wechat: row.wechat,
    address: row.address,
    pickupNotice: row.pickup_notice,
    updated_at: row.updated_at
  }
}

export function getStoreSettings() {
  const row = getDb()
    .prepare(
      `
        SELECT shop_name, phone, wechat, address, pickup_notice, updated_at
        FROM store_settings
        WHERE id = 1
      `
    )
    .get()
  return toStore(row)
}

export function updateStoreSettings(input) {
  const current = getStoreSettings()
  const next = {
    shopName: input.shopName ?? current.shopName,
    phone: input.phone ?? current.phone,
    wechat: input.wechat ?? current.wechat,
    address: input.address ?? current.address,
    pickupNotice: input.pickupNotice ?? current.pickupNotice
  }
  const now = new Date().toISOString()

  getDb()
    .prepare(
      `
        UPDATE store_settings
        SET shop_name = ?, phone = ?, wechat = ?, address = ?, pickup_notice = ?, updated_at = ?
        WHERE id = 1
      `
    )
    .run(next.shopName, next.phone, next.wechat, next.address, next.pickupNotice, now)

  return getStoreSettings()
}
