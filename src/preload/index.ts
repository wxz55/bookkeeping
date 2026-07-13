// src/preload/index.ts
import { contextBridge, ipcRenderer } from 'electron'

/** 暴露给渲染进程的安全 API */
const api = {
  /** 记账记录 */
  expenses: {
    add: (data: {
      amount: number
      category: string
      subcategory: string
      date: string
      note?: string
    }): Promise<number> => ipcRenderer.invoke('expenses:add', data),

    getAll: (): Promise<any[]> => ipcRenderer.invoke('expenses:getAll'),

    getById: (id: number): Promise<any> => ipcRenderer.invoke('expenses:getById', id),

    update: (id: number, data: {
      amount: number
      category: string
      subcategory: string
      date: string
      note?: string
    }): Promise<void> => ipcRenderer.invoke('expenses:update', id, data),

    delete: (id: number): Promise<void> => ipcRenderer.invoke('expenses:delete', id),

    getByMonth: (year: number, month: number): Promise<any[]> =>
      ipcRenderer.invoke('expenses:getByMonth', year, month),

    getMonthTotal: (year: number, month: number): Promise<number> =>
      ipcRenderer.invoke('expenses:getMonthTotal', year, month),
  },

  /** 分类 */
  categories: {
    getAll: (): Promise<any[]> => ipcRenderer.invoke('categories:getAll'),
  },

  /** 统计分析 */
  stats: {
    getCategorySummary: (startDate: string, endDate: string): Promise<any[]> =>
      ipcRenderer.invoke('stats:getCategorySummary', startDate, endDate),
    getMonthlySummary: (startDate: string, endDate: string): Promise<any[]> =>
      ipcRenderer.invoke('stats:getMonthlySummary', startDate, endDate),
    getDailySummary: (startDate: string, endDate: string): Promise<any[]> =>
      ipcRenderer.invoke('stats:getDailySummary', startDate, endDate),
  },

  /** 周期账单 */
  recurring: {
    getAll: (): Promise<any[]> => ipcRenderer.invoke('recurring:getAll'),
    getById: (id: number): Promise<any> => ipcRenderer.invoke('recurring:getById', id),
    add: (data: any): Promise<number> => ipcRenderer.invoke('recurring:add', data),
    update: (id: number, data: any): Promise<void> => ipcRenderer.invoke('recurring:update', id, data),
    delete: (id: number): Promise<void> => ipcRenderer.invoke('recurring:delete', id),
    toggle: (id: number, enabled: boolean): Promise<void> => ipcRenderer.invoke('recurring:toggle', id, enabled),
    nextDueDate: (rec: any): Promise<string | null> => ipcRenderer.invoke('recurring:nextDueDate', rec),
  },

  /** 预算管理 */
  budgets: {
    get: (year: number, month: number): Promise<any> =>
      ipcRenderer.invoke('budgets:get', year, month),
    set: (year: number, month: number, amount: number): Promise<void> =>
      ipcRenderer.invoke('budgets:set', year, month, amount),
    getAll: (): Promise<any[]> => ipcRenderer.invoke('budgets:getAll'),
    getDefault: (): Promise<number | null> => ipcRenderer.invoke('budgets:getDefault'),
  },

  /** 设置 */
  settings: {
    exportData: (options: {
      format: 'xlsx' | 'csv'
      startDate?: string
      endDate?: string
    }): Promise<{ success: boolean; filePath?: string; error?: string }> =>
      ipcRenderer.invoke('settings:export', options),
  },
}

contextBridge.exposeInMainWorld('api', api)
