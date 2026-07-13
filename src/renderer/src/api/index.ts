// src/renderer/src/api/index.ts
import type { Expense, ExpenseInput, CategorySummary, MonthlySummary, DailySummary, Budget, RecurringExpense } from '../types'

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

export const budgetApi = {
  /** 获取某月的预算 */
  async get(year: number, month: number): Promise<Budget | null> {
    return window.api.budgets.get(year, month)
  },

  /** 设置某月的预算 */
  async set(year: number, month: number, amount: number): Promise<void> {
    return window.api.budgets.set(year, month, amount)
  },

  /** 获取所有预算记录 */
  async getAll(): Promise<Budget[]> {
    return window.api.budgets.getAll()
  },

  /** 获取默认预算（最近一次设定的金额） */
  async getDefault(): Promise<number | null> {
    return window.api.budgets.getDefault()
  }
}

export const recurringApi = {
  /** 获取所有周期账单 */
  async getAll(): Promise<RecurringExpense[]> {
    return window.api.recurring.getAll()
  },

  /** 根据 ID 获取单条 */
  async getById(id: number): Promise<RecurringExpense | null> {
    return window.api.recurring.getById(id)
  },

  /** 新增周期账单 */
  async add(data: {
    amount: number
    category: string
    subcategory: string
    cycle: 'monthly' | 'quarterly' | 'yearly'
    day_of_cycle: number
    note?: string
  }): Promise<number> {
    return window.api.recurring.add(data)
  },

  /** 更新周期账单 */
  async update(id: number, data: {
    amount: number
    category: string
    subcategory: string
    cycle: 'monthly' | 'quarterly' | 'yearly'
    day_of_cycle: number
    note?: string
  }): Promise<void> {
    return window.api.recurring.update(id, data)
  },

  /** 删除周期账单 */
  async delete(id: number): Promise<void> {
    return window.api.recurring.delete(id)
  },

  /** 切换启用状态 */
  async toggle(id: number, enabled: boolean): Promise<void> {
    return window.api.recurring.toggle(id, enabled)
  },

  /** 计算下次到期日 */
  async nextDueDate(rec: RecurringExpense): Promise<string | null> {
    return window.api.recurring.nextDueDate(rec)
  }
}

export const settingsApi = {
  /** 导出数据到 Excel 或 CSV 文件 */
  async exportData(options: {
    format: 'xlsx' | 'csv'
    startDate?: string
    endDate?: string
  }): Promise<{ success: boolean; filePath?: string; error?: string }> {
    return window.api.settings.exportData(options)
  }
}
