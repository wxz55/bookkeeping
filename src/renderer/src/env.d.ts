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
  }
}
