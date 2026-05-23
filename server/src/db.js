import fs from 'node:fs'
import path from 'node:path'
import Database from 'better-sqlite3'
import bcrypt from 'bcryptjs'
import { config } from './config.js'

let db

export function getDb() {
  if (!db) {
    fs.mkdirSync(path.dirname(config.databaseUrl), { recursive: true })
    db = new Database(config.databaseUrl)
    db.pragma('foreign_keys = ON')
    migrate(db)
  }
  return db
}

export function closeDb() {
  if (db) {
    db.close()
    db = undefined
  }
}

function migrate(database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      sort_order INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category_id INTEGER,
      price REAL NOT NULL DEFAULT 0,
      unit TEXT NOT NULL DEFAULT '件',
      model TEXT NOT NULL DEFAULT '',
      icon_text TEXT NOT NULL DEFAULT '五',
      brand_source TEXT NOT NULL DEFAULT '',
      material TEXT NOT NULL DEFAULT '',
      length TEXT NOT NULL DEFAULT '',
      width TEXT NOT NULL DEFAULT '',
      height TEXT NOT NULL DEFAULT '',
      load_spec TEXT NOT NULL DEFAULT '',
      feature_1 TEXT NOT NULL DEFAULT '',
      feature_2 TEXT NOT NULL DEFAULT '',
      feature_3 TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'on',
      is_recommended INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS product_images (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER,
      url TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS import_jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL,
      status TEXT NOT NULL,
      total_rows INTEGER NOT NULL DEFAULT 0,
      success_rows INTEGER NOT NULL DEFAULT 0,
      failed_rows INTEGER NOT NULL DEFAULT 0,
      error_summary TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      contact_name TEXT NOT NULL DEFAULT '',
      contact_phone TEXT NOT NULL DEFAULT '',
      total REAL NOT NULL DEFAULT 0,
      count INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'new',
      admin_note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_ref TEXT NOT NULL DEFAULT '',
      name TEXT NOT NULL,
      model TEXT NOT NULL DEFAULT '',
      price REAL NOT NULL DEFAULT 0,
      unit TEXT NOT NULL DEFAULT '件',
      quantity INTEGER NOT NULL DEFAULT 1,
      subtotal REAL NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS store_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      shop_name TEXT NOT NULL DEFAULT '老王起重',
      phone TEXT NOT NULL DEFAULT '13800000000',
      wechat TEXT NOT NULL DEFAULT 'laowang-qizhong',
      address TEXT NOT NULL DEFAULT '五金机电市场 A 区 18 号',
      pickup_notice TEXT NOT NULL DEFAULT '已下单，请到店内提货。',
      updated_at TEXT NOT NULL
    );
  `)

  const now = new Date().toISOString()
  const adminCount = database.prepare('SELECT COUNT(*) AS count FROM admins').get().count
  if (adminCount === 0) {
    database.prepare(`
      INSERT INTO admins (username, password_hash, created_at, updated_at)
      VALUES (?, ?, ?, ?)
    `).run(config.adminUsername, bcrypt.hashSync(config.adminPassword, 10), now, now)
  }

  const categoryCount = database.prepare('SELECT COUNT(*) AS count FROM categories').get().count
  if (categoryCount === 0) {
    const insert = database.prepare(`
      INSERT INTO categories (name, sort_order, status, created_at, updated_at)
      VALUES (?, ?, 'active', ?, ?)
    `)
    ;['起重吊装', '索具配件', '五金工具', '工业耗材'].forEach((name, index) => {
      insert.run(name, index + 1, now, now)
    })
  }

  const storeSettingsCount = database.prepare('SELECT COUNT(*) AS count FROM store_settings').get().count
  if (storeSettingsCount === 0) {
    database.prepare(`
      INSERT INTO store_settings (
        id, shop_name, phone, wechat, address, pickup_notice, updated_at
      )
      VALUES (1, '老王起重', '13800000000', 'laowang-qizhong', '五金机电市场 A 区 18 号', '已下单，请到店内提货。', ?)
    `).run(now)
  }
}
