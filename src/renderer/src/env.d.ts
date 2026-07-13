/// <reference types="vite/client" />

interface Window {
  api: {
    expenses: {
      add: (data: {
        amount: number
        category: string
        subcategory: string
        date: string
        note?: string
      }) => Promise<number>
      getAll: () => Promise<any[]>
      getById: (id: number) => Promise<any>
      update: (id: number, data: {
        amount: number
        category: string
        subcategory: string
        date: string
        note?: string
      }) => Promise<void>
      delete: (id: number) => Promise<void>
      getByMonth: (year: number, month: number) => Promise<any[]>
      getMonthTotal: (year: number, month: number) => Promise<number>
    }
    categories: {
      getAll: () => Promise<any[]>
    }
    stats: {
      getCategorySummary: (startDate: string, endDate: string) => Promise<any[]>
      getMonthlySummary: (startDate: string, endDate: string) => Promise<any[]>
      getDailySummary: (startDate: string, endDate: string) => Promise<any[]>
    }
    budgets: {
      get: (year: number, month: number) => Promise<any>
      set: (year: number, month: number, amount: number) => Promise<void>
      getAll: () => Promise<any[]>
      getDefault: () => Promise<number | null>
    }
    recurring: {
      getAll: () => Promise<any[]>
      getById: (id: number) => Promise<any>
      add: (data: any) => Promise<number>
      update: (id: number, data: any) => Promise<void>
      delete: (id: number) => Promise<void>
      toggle: (id: number, enabled: boolean) => Promise<void>
      nextDueDate: (rec: any) => Promise<string | null>
    }
    settings: {
      exportData: (options: {
        format: 'xlsx' | 'csv'
        startDate?: string
        endDate?: string
      }) => Promise<{ success: boolean; filePath?: string; error?: string }>
    }
  }
}
