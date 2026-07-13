// src/main/database/budgets.ts
import { getDb } from './index'

export interface BudgetRow {
  id: number
  year: number
  month: number
  amount: number
}

/** 获取某月的预算，不存在则返回 undefined */
export function getBudget(year: number, month: number): BudgetRow | undefined {
  const db = getDb()
  const row = db.prepare('SELECT * FROM budgets WHERE year = ? AND month = ?').get(year, month) as
    | BudgetRow
    | undefined
  return row
}

/** 设置（新增或更新）某月的预算 */
export function setBudget(year: number, month: number, amount: number): void {
  const db = getDb()
  db.prepare(
    `INSERT INTO budgets (year, month, amount) VALUES (?, ?, ?)
     ON CONFLICT(year, month) DO UPDATE SET amount = excluded.amount`
  ).run(year, month, amount)
}

/** 获取所有预算记录，按时间倒序 */
export function getAllBudgets(): BudgetRow[] {
  const db = getDb()
  const rows = db.prepare('SELECT * FROM budgets ORDER BY year DESC, month DESC').all() as BudgetRow[]
  return rows
}

/** 获取最近一次设定的预算金额（作为新月份的默认预算） */
export function getDefaultBudget(): number | undefined {
  const db = getDb()
  const row = db
    .prepare('SELECT amount FROM budgets ORDER BY year DESC, month DESC LIMIT 1')
    .get() as { amount: number } | undefined
  return row?.amount
}
