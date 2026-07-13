// src/renderer/src/pages/Home.tsx
import { useState, useEffect } from 'react'
import { Typography, Card, Row, Col, Statistic, Table, Tag, Progress } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { expenseApi, budgetApi } from '../api'
import type { Expense } from '../types'

const { Title } = Typography

export default function Home(): JSX.Element {
  const today = new Date()
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const year = today.getFullYear()
  const month = today.getMonth() + 1

  const [monthTotal, setMonthTotal] = useState(0)
  const [todayTotal, setTodayTotal] = useState(0)
  const [recentExpenses, setRecentExpenses] = useState<Expense[]>([])
  const [budgetAmount, setBudgetAmount] = useState<number | null>(null)
  const [recordCount, setRecordCount] = useState(0)

  const loadData = async (): Promise<void> => {
    // 本月总支出
    const total = await expenseApi.getMonthTotal(year, month)
    setMonthTotal(total)

    // 本月预算
    const budget = await budgetApi.get(year, month)
    if (budget) {
      setBudgetAmount(budget.amount)
    } else {
      // 没有为本月单独设置预算，用默认预算
      const def = await budgetApi.getDefault()
      setBudgetAmount(def)
    }

    // 所有记录
    const all = await expenseApi.getAll()

    // 今日支出
    const todayExpenses = all.filter(e => e.date === todayStr)
    const todaySum = todayExpenses.reduce((sum, e) => sum + e.amount, 0)
    setTodayTotal(todaySum)

    // 记账总数
    setRecordCount(all.length)

    // 最近10条
    setRecentExpenses(all.slice(0, 10))
  }

  useEffect(() => {
    loadData()
  }, [])

  // 最近记录表格列
  const columns: ColumnsType<Expense> = [
    { title: '日期', dataIndex: 'date', key: 'date', width: 120 },
    {
      title: '分类',
      key: 'cat',
      render: (_, r) => <Tag>{r.category} · {r.subcategory}</Tag>
    },
    {
      title: '金额',
      dataIndex: 'amount',
      key: 'amount',
      render: (a: number) => <span style={{ color: '#ff4d4f' }}>¥{a.toFixed(2)}</span>
    },
    { title: '备注', dataIndex: 'note', key: 'note', ellipsis: true }
  ]

  return (
    <div>
      <Title level={3} style={{ marginBottom: 24 }}>📊 首页概览</Title>

      {/* 统计卡片 */}
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={8}>
          <Card>
            <Statistic
              title={`${year}年${month}月总支出`}
              value={monthTotal}
              precision={2}
              prefix="¥"
              valueStyle={{ color: '#ff4d4f' }}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card>
            <Statistic
              title="今日支出"
              value={todayTotal}
              precision={2}
              prefix="¥"
              valueStyle={{ color: todayTotal > 0 ? '#ff4d4f' : '#999' }}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card>
            <Statistic
              title="记账笔数"
              value={recordCount}
              suffix="条"
            />
          </Card>
        </Col>
      </Row>

      {/* 预算进度 */}
      {budgetAmount && budgetAmount > 0 && (() => {
        const usagePercent = Math.round((monthTotal / budgetAmount) * 100)
        const remaining = budgetAmount - monthTotal
        const isOver = monthTotal > budgetAmount
        const isWarning = !isOver && usagePercent >= 80

        return (
          <Card style={{ marginBottom: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ flex: 1 }}>
                <div style={{ marginBottom: 8, fontSize: 14, color: '#666' }}>
                  本月预算进度
                </div>
                <div style={{ fontSize: 24, fontWeight: 'bold', marginBottom: 12 }}>
                  <span style={{ color: isOver ? '#ff4d4f' : '#333' }}>
                    ¥{monthTotal.toFixed(0)}
                  </span>
                  <span style={{ color: '#999', fontSize: 18, fontWeight: 400 }}>
                    {' '}/{' '}¥{budgetAmount.toFixed(0)}
                  </span>
                  <span style={{
                    marginLeft: 16,
                    fontSize: 16,
                    color: isOver ? '#ff4d4f' : remaining >= 0 ? '#52c41a' : '#ff4d4f'
                  }}>
                    {isOver ? `超支 ¥${Math.abs(remaining).toFixed(0)}` : `剩余 ¥${remaining.toFixed(0)}`}
                  </span>
                </div>
                <Progress
                  percent={Math.min(usagePercent, 100)}
                  strokeColor={isOver ? '#ff4d4f' : isWarning ? '#faad14' : '#1677ff'}
                  size={['100%', 20]}
                />
              </div>
              <div style={{ marginLeft: 40, textAlign: 'center' }}>
                <div style={{
                  fontSize: 40,
                  fontWeight: 'bold',
                  color: isOver ? '#ff4d4f' : isWarning ? '#faad14' : '#1677ff'
                }}>
                  {usagePercent}%
                </div>
                <div style={{ color: '#999', fontSize: 13 }}>
                  {isOver ? '⚠️ 已超预算' : isWarning ? '⚡ 预算预警' : '✅ 在预算内'}
                </div>
              </div>
            </div>
          </Card>
        )
      })()}

      {/* 最近记录 */}
      <Card title="最近记账记录">
        <Table
          columns={columns}
          dataSource={recentExpenses}
          rowKey="id"
          pagination={false}
          size="small"
          locale={{ emptyText: '还没有记录，快去记一笔吧！' }}
        />
      </Card>
    </div>
  )
}
