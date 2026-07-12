// src/renderer/src/api/index.ts
import type { Expense, ExpenseInput, CategorySummary, MonthlySummary, DailySummary } from '../types'

/** 将数据库行格式转为 Expense 类型 */
function toExpense(row: any): Expense {
  return {
    ...row,
    is_recurring: Boolean(row.is_recurring)
  }
}

export const expenseApi = {
  /** 新增一笔支出，返回新记录的 id */
  async add(input: ExpenseInput): Promise<number> {
    return window.api.expenses.add(input)
  },

  /** 获取所有支出记录，按日期倒序 */
  async getAll(): Promise<Expense[]> {
    const rows = await window.api.expenses.getAll()
    return rows.map(toExpense)
  },

  /** 获取单条记录 */
  async getById(id: number): Promise<Expense | undefined> {
    const row = await window.api.expenses.getById(id)
    return row ? toExpense(row) : undefined
  },

  /** 更新一条记录 */
  async update(id: number, input: ExpenseInput): Promise<void> {
    return window.api.expenses.update(id, input)
  },

  /** 删除一条记录 */
  async delete(id: number): Promise<void> {
    return window.api.expenses.delete(id)
  },

  /** 获取指定月份的记录 */
  async getByMonth(year: number, month: number): Promise<Expense[]> {
    const rows = await window.api.expenses.getByMonth(year, month)
    return rows.map(toExpense)
  },

  /** 获取指定月份的总支出 */
  async getMonthTotal(year: number, month: number): Promise<number> {
    return window.api.expenses.getMonthTotal(year, month)
  }
}

export const statsApi = {
  /** 按分类汇总指定日期范围的支出 */
  async getCategorySummary(startDate: string, endDate: string): Promise<CategorySummary[]> {
    return window.api.stats.getCategorySummary(startDate, endDate)
  },

  /** 按月汇总指定日期范围的支出 */
  async getMonthlySummary(startDate: string, endDate: string): Promise<MonthlySummary[]> {
    return window.api.stats.getMonthlySummary(startDate, endDate)
  },

  /** 按天汇总指定日期范围的支出 */
  async getDailySummary(startDate: string, endDate: string): Promise<DailySummary[]> {
    return window.api.stats.getDailySummary(startDate, endDate)
  }
}
