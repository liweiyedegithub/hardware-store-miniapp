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
}
