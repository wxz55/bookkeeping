// src/main/database/stats.ts
import { getDb } from './index'

/** 分类汇总结果 */
export interface CategorySummaryRow {
  category: string
  total: number
}

/** 月度汇总结果 */
export interface MonthlySummaryRow {
  year: number
  month: number
  total: number
}

/** 每日汇总结果 */
export interface DailySummaryRow {
  date: string
  total: number
}

/**
 * 按一级分类汇总指定日期范围内的总支出
 * 用于饼图展示各分类占比
 */
export function getCategorySummary(startDate: string, endDate: string): CategorySummaryRow[] {
  const db = getDb()
  return db.prepare(`
    SELECT category, COALESCE(SUM(amount), 0) as total
    FROM expenses
    WHERE date >= @startDate AND date <= @endDate
    GROUP BY category
    ORDER BY total DESC
  `).all({ startDate, endDate }) as CategorySummaryRow[]
}

/**
 * 按月汇总指定日期范围内的总支出
 * 用于柱状图展示月度对比
 */
export function getMonthlySummary(startDate: string, endDate: string): MonthlySummaryRow[] {
  const db = getDb()
  // 从 date 字段（格式 YYYY-MM-DD）中提取年份和月份，按年月分组
  return db.prepare(`
    SELECT
      CAST(SUBSTR(date, 1, 4) AS INTEGER) as year,
      CAST(SUBSTR(date, 6, 2) AS INTEGER) as month,
      COALESCE(SUM(amount), 0) as total
    FROM expenses
    WHERE date >= @startDate AND date <= @endDate
    GROUP BY year, month
    ORDER BY year ASC, month ASC
  `).all({ startDate, endDate }) as MonthlySummaryRow[]
}

/**
 * 按天汇总指定日期范围内的总支出
 * 用于折线图展示消费趋势
 */
export function getDailySummary(startDate: string, endDate: string): DailySummaryRow[] {
  const db = getDb()
  return db.prepare(`
    SELECT date, COALESCE(SUM(amount), 0) as total
    FROM expenses
    WHERE date >= @startDate AND date <= @endDate
    GROUP BY date
    ORDER BY date ASC
  `).all({ startDate, endDate }) as DailySummaryRow[]
}
