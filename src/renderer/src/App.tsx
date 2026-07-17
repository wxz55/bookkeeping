// src/renderer/src/App.tsx
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { ConfigProvider } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import AppLayout from './components/AppLayout'
import Home from './pages/Home'
import AddExpense from './pages/AddExpense'
import ExpenseList from './pages/ExpenseList'
import Stats from './pages/Stats'
import CalendarPage from './pages/CalendarPage'
import BudgetPage from './pages/BudgetPage'
import RecurringPage from './pages/RecurringPage'
import SnakeGame from './pages/SnakeGame'
import SettingsPage from './pages/SettingsPage'
import './styles/global.css'

export default function App(): JSX.Element {
  return (
    <ConfigProvider locale={zhCN}>
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/add" element={<AddExpense />} />
            <Route path="/list" element={<ExpenseList />} />
            <Route path="/stats" element={<Stats />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/budget" element={<BudgetPage />} />
            <Route path="/recurring" element={<RecurringPage />} />
            <Route path="/snake" element={<SnakeGame />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </ConfigProvider>
  )
}
