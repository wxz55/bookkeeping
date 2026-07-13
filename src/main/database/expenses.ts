// src/main/database/expenses.ts
import { getDb } from './index'

export interface ExpenseRow {
  id: number
  amount: number
  category: string
  subcategory: string
  date: string
  note: string
  is_recurring: number
  created_at: string
  updated_at: string
}

export interface ExpenseInput {
  amount: number
  category: string
  subcategory: string
  date: string
  note?: string
}

/** 新增一条记账记录，返回新记录的 id */
export function addExpense(input: ExpenseInput): number {
  const db = getDb()
  const stmt = db.prepare(`
    INSERT INTO expenses (amount, category, subcategory, date, note)
    VALUES (@amount, @category, @subcategory, @date, @note)
  `)
  const result = stmt.run({
    amount: input.amount,
    category: input.category,
    subcategory: input.subcategory,
    date: input.date,
    note: input.note || ''
  })
  return result.lastInsertRowid as number
}

/** 获取所有记账记录，按日期倒序 */
export function getAllExpenses(): ExpenseRow[] {
  const db = getDb()
  return db.prepare('SELECT * FROM expenses ORDER BY date DESC, id DESC').all() as ExpenseRow[]
}

/** 根据 ID 获取单条记录 */
export function getExpenseById(id: number): ExpenseRow | undefined {
  const db = getDb()
  return db.prepare('SELECT * FROM expenses WHERE id = ?').get(id) as ExpenseRow | undefined
}

/** 更新一条记账记录 */
export function updateExpense(id: number, input: ExpenseInput): void {
  const db = getDb()
  db.prepare(`
    UPDATE expenses
    SET amount = @amount, category = @category, subcategory = @subcategory,
        date = @date, note = @note, updated_at = datetime('now', 'localtime')
    WHERE id = @id
  `).run({ ...input, note: input.note || '', id })
}

/** 删除一条记账记录 */
export function deleteExpense(id: number): void {
  const db = getDb()
  db.prepare('DELETE FROM expenses WHERE id = ?').run(id)
}

/** 获取指定月份的所有记账记录 */
export function getExpensesByMonth(year: number, month: number): ExpenseRow[] {
  const db = getDb()
  const prefix = `${year}-${String(month).padStart(2, '0')}`
  return db.prepare(
    'SELECT * FROM expenses WHERE date LIKE ? ORDER BY date DESC, id DESC'
  ).all(`${prefix}%`) as ExpenseRow[]
}

/** 按日期范围获取记账记录（含起止日） */
export function getExpensesByDateRange(startDate: string, endDate: string): ExpenseRow[] {
  const db = getDb()
  return db.prepare(
    'SELECT * FROM expenses WHERE date >= ? AND date <= ? ORDER BY date DESC, id DESC'
  ).all(startDate, endDate) as ExpenseRow[]
}

/** 获取指定月份的总支出 */
export function getMonthTotal(year: number, month: number): number {
  const db = getDb()
  const prefix = `${year}-${String(month).padStart(2, '0')}`
  const row = db.prepare(
    'SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE date LIKE ?'
  ).get(`${prefix}%`) as { total: number }
  return row.total
}
