// src/main/database/index.ts
import Database from 'better-sqlite3'
import path from 'path'
import { app } from 'electron'

let db: Database.Database | null = null

/** 迁移：为已有表补加列（忽略已存在的列） */
function migrateRecurringColumns(database: Database.Database): void {
  const cols = database.pragma('table_info(recurring_expenses)') as Array<{ name: string }>
  const names = new Set(cols.map(c => c.name))
  if (!names.has('created_at')) {
    database.exec("ALTER TABLE recurring_expenses ADD COLUMN created_at TEXT DEFAULT (datetime('now', 'localtime'))")
  }
  if (!names.has('last_generated_date')) {
    database.exec('ALTER TABLE recurring_expenses ADD COLUMN last_generated_date TEXT')
  }
}

/** 获取用户数据目录下的数据库路径 */
function getDbPath(): string {
  const userDataPath = app.getPath('userData')
  return path.join(userDataPath, 'suishisuiji.db')
}

/** 获取数据库实例（单例），首次调用时自动初始化 */
export function getDb(): Database.Database {
  if (db) return db

  db = new Database(getDbPath())

  // 开启 WAL 模式，提升并发读写性能
  db.pragma('journal_mode = WAL')

  // 建表
  db.exec(`
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      amount REAL NOT NULL,
      category TEXT NOT NULL,
      subcategory TEXT NOT NULL,
      date TEXT NOT NULL,
      note TEXT DEFAULT '',
      is_recurring INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS budgets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      year INTEGER NOT NULL,
      month INTEGER NOT NULL,
      amount REAL NOT NULL,
      UNIQUE(year, month)
    );

    CREATE TABLE IF NOT EXISTS recurring_expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      amount REAL NOT NULL,
      category TEXT NOT NULL,
      subcategory TEXT NOT NULL,
      cycle TEXT NOT NULL CHECK(cycle IN ('monthly', 'quarterly', 'yearly')),
      day_of_cycle INTEGER NOT NULL,
      enabled INTEGER DEFAULT 1,
      note TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      last_generated_date TEXT
    );
  `)

  // 迁移：为已有 recurring_expenses 表补加列
  migrateRecurringColumns(db)

  return db
}
