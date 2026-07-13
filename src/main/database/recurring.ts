// src/main/database/recurring.ts
import { getDb } from './index'

/** 周期账单数据库行 */
export interface RecurringRow {
  id: number
  amount: number
  category: string
  subcategory: string
  cycle: 'monthly' | 'quarterly' | 'yearly'
  day_of_cycle: number
  enabled: number  // SQLite 存 0/1
  note: string
  created_at: string
  last_generated_date: string | null
}

/** 新增周期账单的输入 */
export interface RecurringInput {
  amount: number
  category: string
  subcategory: string
  cycle: 'monthly' | 'quarterly' | 'yearly'
  day_of_cycle: number
  note?: string
}

/** 格式化 Date 为 YYYY-MM-DD */
function fmtDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** 计算下次到期日（严格在 afterDate 之后），无下一期则返回 null */
export function calculateNextDueDate(rec: RecurringRow, afterDate: string): string | null {
  const [ay, am, ad] = afterDate.split('-').map(Number)
  const after = new Date(ay, am - 1, ad)

  // 取创建日期作为锚点
  const createdDate = rec.created_at ? rec.created_at.split(' ')[0] : afterDate
  const [cy, cm] = createdDate.split('-').map(Number)

  // 找到第一个 due date（锚点当月 day_of_cycle，如果小于创建日则推到下一周期）
  let first: Date
  if (rec.cycle === 'monthly') {
    first = new Date(cy, cm - 1, rec.day_of_cycle)
    if (first < new Date(cy, cm - 1, 1)) first = new Date(cy, cm, rec.day_of_cycle)
  } else if (rec.cycle === 'quarterly') {
    first = new Date(cy, cm - 1, rec.day_of_cycle)
    if (first < new Date(cy, cm - 1, 1)) first = new Date(cy, cm + 2, rec.day_of_cycle)
  } else {
    // yearly
    first = new Date(cy, cm - 1, rec.day_of_cycle)
    if (first < new Date(cy, cm - 1, 1)) first = new Date(cy + 1, cm - 1, rec.day_of_cycle)
  }

  const interval = rec.cycle === 'monthly' ? 1 : rec.cycle === 'quarterly' ? 3 : 12

  // 推进直到超过 afterDate
  let cursor = first
  // 安全上限：最多推 120 期（10年），防止死循环
  let safety = 0
  while (cursor <= after && safety < 120) {
    cursor = new Date(cursor.getFullYear(), cursor.getMonth() + interval, rec.day_of_cycle)
    safety++
  }

  if (cursor <= after) return null // 超出安全上限
  return fmtDate(cursor)
}

/** 获取所有周期账单 */
export function getAllRecurring(): RecurringRow[] {
  const db = getDb()
  return db.prepare('SELECT * FROM recurring_expenses ORDER BY id DESC').all() as RecurringRow[]
}

/** 根据 ID 获取单条周期账单 */
export function getRecurringById(id: number): RecurringRow | undefined {
  const db = getDb()
  return db.prepare('SELECT * FROM recurring_expenses WHERE id = ?').get(id) as RecurringRow | undefined
}

/** 新增周期账单 */
export function addRecurring(input: RecurringInput): number {
  const db = getDb()
  const stmt = db.prepare(`
    INSERT INTO recurring_expenses (amount, category, subcategory, cycle, day_of_cycle, note, enabled)
    VALUES (@amount, @category, @subcategory, @cycle, @day_of_cycle, @note, 1)
  `)
  const result = stmt.run({
    amount: input.amount,
    category: input.category,
    subcategory: input.subcategory,
    cycle: input.cycle,
    day_of_cycle: input.day_of_cycle,
    note: input.note || ''
  })
  return result.lastInsertRowid as number
}

/** 更新周期账单 */
export function updateRecurring(id: number, input: RecurringInput): void {
  const db = getDb()
  db.prepare(`
    UPDATE recurring_expenses
    SET amount = @amount, category = @category, subcategory = @subcategory,
        cycle = @cycle, day_of_cycle = @day_of_cycle, note = @note
    WHERE id = @id
  `).run({ ...input, note: input.note || '', id })
}

/** 删除周期账单 */
export function deleteRecurring(id: number): void {
  const db = getDb()
  db.prepare('DELETE FROM recurring_expenses WHERE id = ?').run(id)
}

/** 切换启用状态 */
export function toggleRecurring(id: number, enabled: boolean): void {
  const db = getDb()
  db.prepare('UPDATE recurring_expenses SET enabled = ? WHERE id = ?').run(enabled ? 1 : 0, id)
}

/**
 * 启动时调用：为所有启用的周期账单补录到期但未生成的记账记录
 */
export function generateDueExpenses(): void {
  const db = getDb()
  const today = fmtDate(new Date())

  const rows = db.prepare(
    'SELECT * FROM recurring_expenses WHERE enabled = 1'
  ).all() as RecurringRow[]

  for (const rec of rows) {
    // 游标起点：上次已生成日期，或创建日期
    let cursor = rec.last_generated_date || (rec.created_at ? rec.created_at.split(' ')[0] : today)

    let safety = 0
    while (safety < 120) {
      const nextDate = calculateNextDueDate(rec, cursor)
      if (!nextDate || nextDate > today) break

      // 检查是否已经生成过（防止重复）
      const exists = db.prepare(`
        SELECT id FROM expenses
        WHERE date = ? AND amount = ? AND category = ? AND subcategory = ? AND is_recurring = 1
      `).get(nextDate, rec.amount, rec.category, rec.subcategory)

      if (!exists) {
        db.prepare(`
          INSERT INTO expenses (amount, category, subcategory, date, note, is_recurring)
          VALUES (?, ?, ?, ?, ?, 1)
        `).run(rec.amount, rec.category, rec.subcategory, nextDate, rec.note || '')
      }

      // 更新游标和 last_generated_date
      cursor = nextDate
      db.prepare('UPDATE recurring_expenses SET last_generated_date = ? WHERE id = ?').run(nextDate, rec.id)
      safety++
    }
  }
}
