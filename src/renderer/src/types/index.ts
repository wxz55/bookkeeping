// src/renderer/src/types/index.ts

/** 一笔记账记录 */
export interface Expense {
  id: number
  /** 金额（元），精确到分 */
  amount: number
  /** 一级分类，如 "餐饮食品" */
  category: string
  /** 二级分类，如 "早午晚餐" */
  subcategory: string
  /** 消费日期，格式 YYYY-MM-DD */
  date: string
  /** 备注，可选 */
  note?: string
  /** 是否为周期账单自动生成 */
  is_recurring: boolean
  /** 创建时间 ISO 字符串 */
  created_at: string
  /** 更新时间 ISO 字符串 */
  updated_at: string
}

/** 新增记账记录的输入（不需要 id 和时间戳） */
export interface ExpenseInput {
  amount: number
  category: string
  subcategory: string
  date: string
  note?: string
}

/** 一级大类及其下的二级小类 */
export interface Category {
  name: string
  icon: string
  subcategories: string[]
}

/** 预算设置 */
export interface Budget {
  id: number
  year: number
  month: number
  amount: number
}

/** 周期账单 */
export interface RecurringExpense {
  id: number
  amount: number
  category: string
  subcategory: string
  cycle: 'monthly' | 'quarterly' | 'yearly'
  day_of_cycle: number
  enabled: boolean
  note?: string
}

/** 统计：分类汇总 */
export interface CategorySummary {
  category: string
  total: number
}

/** 统计：月度汇总 */
export interface MonthlySummary {
  year: number
  month: number
  total: number
}

/** 统计：每日汇总 */
export interface DailySummary {
  date: string
  total: number
}
