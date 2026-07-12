// src/renderer/src/pages/AddExpense.tsx
import { Typography } from 'antd'
import ExpenseForm from '../components/ExpenseForm'

const { Title } = Typography

export default function AddExpense(): JSX.Element {
  return (
    <div>
      <Title level={3} style={{ marginBottom: 24 }}>✏️ 记一笔</Title>
      <ExpenseForm />
    </div>
  )
}
