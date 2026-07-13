// src/renderer/src/pages/BudgetPage.tsx
import { useState, useEffect, useMemo } from 'react'
import {
  Typography,
  Card,
  Table,
  Progress,
  Tag,
  InputNumber,
  Button,
  DatePicker,
  Spin,
  Empty,
  message,
  Space
} from 'antd'
import { SaveOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import dayjs, { type Dayjs } from 'dayjs'
import { budgetApi, expenseApi } from '../api'
import type { Budget } from '../types'

const { Title } = Typography

/** 预算历史中的一行（合并预算与当月实际支出） */
interface BudgetRow {
  year: number
  month: number
  budgetAmount: number
  actualTotal: number
  remaining: number
  usagePercent: number
  status: 'normal' | 'warning' | 'over'
}

export default function BudgetPage(): JSX.Element {
  // --- 加载状态 ---
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  // --- 预算历史列表 ---
  const [rows, setRows] = useState<BudgetRow[]>([])

  // --- 设置预算的表单 ---
  const [selectedMonth, setSelectedMonth] = useState<Dayjs>(dayjs())
  const [budgetAmount, setBudgetAmount] = useState<number | null>(null)
  const [defaultAmount, setDefaultAmount] = useState<number | null>(null)

  // --- 加载数据 ---
  useEffect(() => {
    let cancelled = false

    async function fetchData(): Promise<void> {
      setLoading(true)
      try {
        // 并行：所有预算记录 + 默认预算金额
        const [budgets, defAmt] = await Promise.all([
          budgetApi.getAll(),
          budgetApi.getDefault()
        ])

        if (cancelled) return

        setDefaultAmount(defAmt)

        // 预填当前月份的预算金额
        const now = dayjs()
        const curBudget = await budgetApi.get(now.year(), now.month() + 1)
        if (!cancelled) {
          setBudgetAmount(curBudget ? curBudget.amount : defAmt)
        }

        if (budgets.length === 0) {
          setRows([])
          setLoading(false)
          return
        }

        // 为每条预算记录获取当月实际支出
        const rowPromises = budgets.map(async (b: Budget) => {
          const total = await expenseApi.getMonthTotal(b.year, b.month)
          const remaining = b.amount - total
          const usagePercent = b.amount > 0 ? Math.round((total / b.amount) * 100) : 0
          let status: BudgetRow['status'] = 'normal'
          if (total > b.amount) status = 'over'
          else if (usagePercent >= 80) status = 'warning'

          return {
            year: b.year,
            month: b.month,
            budgetAmount: b.amount,
            actualTotal: total,
            remaining,
            usagePercent,
            status
          } as BudgetRow
        })

        const result = await Promise.all(rowPromises)
        if (!cancelled) setRows(result)
      } catch (err) {
        console.error('获取预算数据失败:', err)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchData()
    return () => { cancelled = true }
  }, [])

  // --- 保存预算 ---
  const handleSave = async (): Promise<void> => {
    if (!budgetAmount || budgetAmount <= 0) {
      message.warning('请输入有效的预算金额')
      return
    }

    setSaving(true)
    try {
      const year = selectedMonth.year()
      const month = selectedMonth.month() + 1
      await budgetApi.set(year, month, budgetAmount)

      // 刷新默认金额
      const defAmt = await budgetApi.getDefault()
      setDefaultAmount(defAmt)

      // 更新列表中的对应行（或新增）
      const total = await expenseApi.getMonthTotal(year, month)
      const remaining = budgetAmount - total
      const usagePercent = budgetAmount > 0 ? Math.round((total / budgetAmount) * 100) : 0
      let status: BudgetRow['status'] = 'normal'
      if (total > budgetAmount) status = 'over'
      else if (usagePercent >= 80) status = 'warning'

      const newRow: BudgetRow = { year, month, budgetAmount, actualTotal: total, remaining, usagePercent, status }

      setRows(prev => {
        const filtered = prev.filter(r => !(r.year === year && r.month === month))
        // 按时间倒序插入
        const merged = [...filtered, newRow].sort((a, b) => b.year - a.year || b.month - a.month)
        return merged
      })

      message.success(`${year}年${month}月预算已保存`)
    } catch (err) {
      console.error('保存预算失败:', err)
      message.error('保存失败，请重试')
    } finally {
      setSaving(false)
    }
  }

  // --- 月份变化时，自动填入默认预算金额 ---
  const handleMonthChange = async (date: Dayjs | null): Promise<void> => {
    if (!date) return
    setSelectedMonth(date)

    // 查该月是否已有预算
    const year = date.year()
    const month = date.month() + 1
    const existing = await budgetApi.get(year, month)
    if (existing) {
      setBudgetAmount(existing.amount)
    } else {
      // 用默认金额预填
      const def = await budgetApi.getDefault()
      setBudgetAmount(def)
    }
  }

  // --- 表格列定义 ---
  const columns: ColumnsType<BudgetRow> = [
    {
      title: '月份',
      key: 'month',
      width: 120,
      render: (_, r) => `${r.year}年${r.month}月`
    },
    {
      title: '预算金额',
      dataIndex: 'budgetAmount',
      key: 'budget',
      width: 130,
      render: (v: number) => <span style={{ fontWeight: 500 }}>¥{v.toFixed(0)}</span>
    },
    {
      title: '实际支出',
      dataIndex: 'actualTotal',
      key: 'actual',
      width: 130,
      render: (v: number) => (
        <span style={{ color: '#ff4d4f', fontWeight: 500 }}>¥{v.toFixed(0)}</span>
      )
    },
    {
      title: '剩余',
      dataIndex: 'remaining',
      key: 'remaining',
      width: 120,
      render: (v: number) => {
        if (v >= 0) return <span style={{ color: '#52c41a' }}>¥{v.toFixed(0)}</span>
        return <span style={{ color: '#ff4d4f' }}>超支 ¥{Math.abs(v).toFixed(0)}</span>
      }
    },
    {
      title: '使用率',
      key: 'progress',
      width: 200,
      render: (_, r) => {
        const color = r.status === 'over' ? '#ff4d4f' : r.status === 'warning' ? '#faad14' : '#1677ff'
        return <Progress percent={Math.min(r.usagePercent, 100)} strokeColor={color} size="small" />
      }
    },
    {
      title: '状态',
      key: 'status',
      width: 80,
      render: (_, r) => {
        if (r.status === 'over') return <Tag color="red">超支</Tag>
        if (r.status === 'warning') return <Tag color="gold">预警</Tag>
        return <Tag color="green">正常</Tag>
      }
    }
  ]

  // --- 预算预警规则说明 ---
  const rulesExtra = useMemo(() => (
    <div style={{ marginTop: 16, display: 'flex', gap: 24, fontSize: 13, color: '#999' }}>
      <span>💰 预算预警规则：</span>
      <span><Tag color="green" style={{ marginRight: 4 }}>正常</Tag>当月支出低于预算 80%</span>
      <span><Tag color="gold" style={{ marginRight: 4 }}>预警</Tag>当月支出达到预算 80%~100%</span>
      <span><Tag color="red" style={{ marginRight: 4 }}>超支</Tag>当月支出超过预算</span>
    </div>
  ), [])

  return (
    <div style={{ padding: 24 }}>
      <Title level={4} style={{ marginBottom: 24 }}>预算管理</Title>

      <Spin spinning={loading}>
        {/* 设置预算的表单 */}
        <Card title="设置月度预算" style={{ marginBottom: 24 }}>
          <Space wrap>
            <DatePicker
              picker="month"
              value={selectedMonth}
              onChange={handleMonthChange}
              allowClear={false}
              format="YYYY年M月"
              style={{ width: 160 }}
            />
            <InputNumber
              value={budgetAmount}
              onChange={(v) => setBudgetAmount(v)}
              placeholder="输入预算金额"
              min={0}
              step={100}
              precision={0}
              prefix="¥"
              style={{ width: 200 }}
              onPressEnter={handleSave}
            />
            <Button
              type="primary"
              icon={<SaveOutlined />}
              onClick={handleSave}
              loading={saving}
            >
              保存预算
            </Button>
            {defaultAmount && (
              <span style={{ color: '#999', fontSize: 13 }}>
                当前默认预算：¥{defaultAmount.toFixed(0)}/月
              </span>
            )}
          </Space>
        </Card>

        {/* 预算历史 */}
        <Card title="预算使用记录">
          {rows.length === 0 ? (
            <Empty description="还没有设置预算，在上方设置你的月度预算吧" />
          ) : (
            <Table
              columns={columns}
              dataSource={rows}
              rowKey={(r) => `${r.year}-${r.month}`}
              pagination={{ pageSize: 12, showSizeChanger: false }}
              size="middle"
            />
          )}
          {rulesExtra}
        </Card>
      </Spin>
    </div>
  )
}
