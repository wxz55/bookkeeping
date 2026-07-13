// src/main/index.ts
import { app, BrowserWindow, ipcMain, dialog } from 'electron'
import path from 'path'
import fs from 'fs'
import * as XLSX from 'xlsx'
import {
  addExpense,
  getAllExpenses,
  getExpenseById,
  updateExpense,
  deleteExpense,
  getExpensesByMonth,
  getMonthTotal,
  getExpensesByDateRange
} from './database/expenses'
import {
  getCategorySummary,
  getMonthlySummary,
  getDailySummary
} from './database/stats'
import { getBudget, setBudget, getAllBudgets, getDefaultBudget } from './database/budgets'
import {
  getAllRecurring,
  getRecurringById,
  addRecurring,
  updateRecurring,
  deleteRecurring,
  toggleRecurring,
  generateDueExpenses,
  calculateNextDueDate
} from './database/recurring'

let mainWindow: BrowserWindow | null = null

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 750,
    minWidth: 900,
    minHeight: 600,
    title: '随时随记',
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      nodeIntegration: false,
      contextIsolation: true
    }
  })

  // 开发模式加载 dev server，生产模式加载打包文件
  if (process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'))
  }
}

// ---- IPC 处理器注册 ----

function registerIpcHandlers(): void {
  // 记账记录
  ipcMain.handle('expenses:add', (_event, data) => addExpense(data))
  ipcMain.handle('expenses:getAll', () => getAllExpenses())
  ipcMain.handle('expenses:getById', (_event, id) => getExpenseById(id))
  ipcMain.handle('expenses:update', (_event, id, data) => updateExpense(id, data))
  ipcMain.handle('expenses:delete', (_event, id) => deleteExpense(id))
  ipcMain.handle('expenses:getByMonth', (_event, year, month) => getExpensesByMonth(year, month))
  ipcMain.handle('expenses:getMonthTotal', (_event, year, month) => getMonthTotal(year, month))

  // 统计
  ipcMain.handle('stats:getCategorySummary', (_event, startDate, endDate) =>
    getCategorySummary(startDate, endDate)
  )
  ipcMain.handle('stats:getMonthlySummary', (_event, startDate, endDate) =>
    getMonthlySummary(startDate, endDate)
  )
  ipcMain.handle('stats:getDailySummary', (_event, startDate, endDate) =>
    getDailySummary(startDate, endDate)
  )

  // 预算
  ipcMain.handle('budgets:get', (_event, year: number, month: number) =>
    getBudget(year, month) ?? null
  )
  ipcMain.handle('budgets:set', (_event, year: number, month: number, amount: number) => {
    setBudget(year, month, amount)
  })
  ipcMain.handle('budgets:getAll', () => getAllBudgets())
  ipcMain.handle('budgets:getDefault', () => getDefaultBudget() ?? null)

  // 周期账单
  ipcMain.handle('recurring:getAll', () => getAllRecurring())
  ipcMain.handle('recurring:getById', (_event, id: number) => getRecurringById(id) ?? null)
  ipcMain.handle('recurring:add', (_event, data) => addRecurring(data))
  ipcMain.handle('recurring:update', (_event, id: number, data) => updateRecurring(id, data))
  ipcMain.handle('recurring:delete', (_event, id: number) => deleteRecurring(id))
  ipcMain.handle('recurring:toggle', (_event, id: number, enabled: boolean) => toggleRecurring(id, enabled))
  ipcMain.handle('recurring:nextDueDate', (_event, rec) => calculateNextDueDate(rec, rec.last_generated_date || rec.created_at?.split(' ')[0] || new Date().toISOString().split('T')[0]))

  // 分类 — 暂时返回前端常量，后续会从数据库读取（支持自定义）
  ipcMain.handle('categories:getAll', () => {
    return []
  })

  // 设置 — 数据导出
  ipcMain.handle('settings:export', async (_event, options: {
    format: 'xlsx' | 'csv'
    startDate?: string
    endDate?: string
  }) => {
    try {
      // 1. 查询数据
      const rows = options.startDate && options.endDate
        ? getExpensesByDateRange(options.startDate, options.endDate)
        : getAllExpenses()

      if (rows.length === 0) {
        return { success: false, error: '没有可导出的数据' }
      }

      // 2. 整理导出字段
      const data = rows.map(r => ({
        '日期': r.date,
        '金额': r.amount,
        '一级分类': r.category,
        '二级分类': r.subcategory,
        '备注': r.note || '',
        '周期生成': r.is_recurring ? '是' : '否'
      }))

      // 3. 弹出保存对话框
      const ext = options.format === 'csv' ? 'csv' : 'xlsx'
      const filters = options.format === 'csv'
        ? [{ name: 'CSV 文件', extensions: ['csv'] }]
        : [{ name: 'Excel 文件', extensions: ['xlsx'] }]

      const result = await dialog.showSaveDialog(mainWindow!, {
        title: '导出账单数据',
        defaultPath: `记账数据_${new Date().toISOString().split('T')[0]}.${ext}`,
        filters
      })

      if (result.canceled || !result.filePath) {
        return { success: false, error: '已取消' }
      }

      // 4. 写入文件
      if (options.format === 'csv') {
        const ws = XLSX.utils.json_to_sheet(data)
        const csv = XLSX.utils.sheet_to_csv(ws)
        fs.writeFileSync(result.filePath, '﻿' + csv, 'utf-8') // BOM 头让 Excel 正确识别中文
      } else {
        const wb = XLSX.utils.book_new()
        const ws = XLSX.utils.json_to_sheet(data)
        // 设置列宽
        ws['!cols'] = [
          { wch: 12 },  // 日期
          { wch: 10 },  // 金额
          { wch: 10 },  // 一级分类
          { wch: 10 },  // 二级分类
          { wch: 30 },  // 备注
          { wch: 8 },   // 周期生成
        ]
        XLSX.utils.book_append_sheet(wb, ws, '账单数据')
        XLSX.writeFile(wb, result.filePath)
      }

      return { success: true, filePath: result.filePath }
    } catch (err: any) {
      console.error('导出失败:', err)
      return { success: false, error: err.message || '导出失败' }
    }
  })
}

// ---- 应用生命周期 ----

app.whenReady().then(() => {
  registerIpcHandlers()
  // 启动时补录到期的周期账单
  generateDueExpenses()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
