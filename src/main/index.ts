// src/main/index.ts
import { app, BrowserWindow, ipcMain } from 'electron'
import path from 'path'
import {
  addExpense,
  getAllExpenses,
  getExpenseById,
  updateExpense,
  deleteExpense,
  getExpensesByMonth,
  getMonthTotal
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
