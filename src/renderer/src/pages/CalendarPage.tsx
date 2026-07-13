// src/renderer/src/pages/CalendarPage.tsx
import { useState, useEffect, useMemo, useCallback } from 'react'
import { Calendar, Modal, List, Tag, Typography, Spin, Empty, Card } from 'antd'
import type { Dayjs } from 'dayjs'
import dayjs from 'dayjs'
import { expenseApi, statsApi } from '../api'
import type { Expense } from '../types'

const { Text, Title } = Typography

/** 11 个分类对应标签颜色，与饼图颜色保持一致 */
const CATEGORY_COLORS: Record<string, string> = {
  '餐饮食品': '#ff6b6b',
  '交通出行': '#feca57',
  '购物消费': '#48dbfb',
  '住房居家': '#ff9ff3',
  '娱乐休闲': '#54a0ff',
  '医疗健康': '#5f27cd',
  '教育学习': '#01a3a4',
  '人情往来': '#f368e0',
  '通讯订阅': '#ff9f43',
  '金融保险': '#0abde3',
  '其他支出': '#8395a7'
}

export default function CalendarPage(): JSX.Element {
  // 当前显示的月份（用于加载数据和跟随用户切换月份）
  const [currentMonth, setCurrentMonth] = useState(dayjs())

  // 加载状态
  const [loading, setLoading] = useState(false)

  // 每日汇总数据：日期 → 当日总支出
  const [dailyMap, setDailyMap] = useState<Map<string, number>>(new Map())
  // 当月最高单日支出（用于颜色深浅计算）
  const [maxDaily, setMaxDaily] = useState(0)

  // 当月所有记录（点击日期时从中筛选，避免重复请求）
  const [monthExpenses, setMonthExpenses] = useState<Expense[]>([])

  // 弹窗状态
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedExpenses, setSelectedExpenses] = useState<Expense[]>([])

  // 当月变化时，重新加载数据
  useEffect(() => {
    let cancelled = false

    async function fetchData(): Promise<void> {
      setLoading(true)
      const year = currentMonth.year()
      const month = currentMonth.month() + 1 // dayjs 月份从 0 开始

      const startDate = currentMonth.startOf('month').format('YYYY-MM-DD')
      const endDate = currentMonth.endOf('month').format('YYYY-MM-DD')

      try {
        // 并行请求：每日汇总 + 当月全部记录
        const [dailyData, expenses] = await Promise.all([
          statsApi.getDailySummary(startDate, endDate),
          expenseApi.getByMonth(year, month)
        ])

        if (cancelled) return

        // 构建日期映射，同时找到最高支出用于颜色计算
        const map = new Map<string, number>()
        let max = 0
        for (const d of dailyData) {
          map.set(d.date, d.total)
          if (d.total > max) max = d.total
        }

        setDailyMap(map)
        setMaxDaily(max)
        setMonthExpenses(expenses)
      } catch (err) {
        console.error('获取日历数据失败:', err)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchData()
    return () => { cancelled = true }
  }, [currentMonth])

  // 点击日期 → 从当月记录中筛选该日明细，有记录才弹窗
  const handleSelect = useCallback((date: Dayjs) => {
    const dateStr = date.format('YYYY-MM-DD')
    const dayExpenses = monthExpenses.filter(e => e.date === dateStr)

    if (dayExpenses.length === 0) return

    setSelectedDate(dateStr)
    setSelectedExpenses(dayExpenses)
    setModalOpen(true)
  }, [monthExpenses])

  // 用户切换月份时更新 currentMonth
  const handlePanelChange = useCallback((date: Dayjs) => {
    setCurrentMonth(date)
  }, [])

  // 自定义每个日期单元格的渲染：显示当日支出金额
  const dateCellRender = useCallback((date: Dayjs): React.ReactNode => {
    const dateStr = date.format('YYYY-MM-DD')
    const total = dailyMap.get(dateStr)

    if (!total || total === 0) return null

    // 根据当日支出占当月最高支出的比例，计算背景色深浅
    const ratio = maxDaily > 0 ? total / maxDaily : 0
    // 透明度范围：15% ~ 85%
    const alpha = 0.15 + ratio * 0.7
    const bgColor = `rgba(255, 107, 107, ${alpha.toFixed(2)})`
    // 深色背景用白字，浅色背景用红字
    const textColor = ratio > 0.55 ? '#fff' : '#cf1322'

    // 金额格式化：>=100 显示整数，>=10 显示一位小数，<10 显示两位
    const displayAmount = total >= 100
      ? `¥${total.toFixed(0)}`
      : total >= 10
        ? `¥${total.toFixed(1)}`
        : `¥${total.toFixed(2)}`

    return (
      <div
        style={{
          position: 'absolute',
          bottom: 2,
          left: 2,
          right: 2,
          textAlign: 'center',
          fontSize: 11,
          lineHeight: '18px',
          borderRadius: 4,
          background: bgColor,
          color: textColor,
          fontWeight: ratio > 0.55 ? 600 : 400,
          cursor: 'pointer'
        }}
      >
        {displayAmount}
      </div>
    )
  }, [dailyMap, maxDaily])

  // 弹窗中当日合计
  const modalTotal = useMemo(() =>
    selectedExpenses.reduce((sum, e) => sum + e.amount, 0),
    [selectedExpenses]
  )

  return (
    <div style={{ padding: 24 }}>
      <Title level={4} style={{ marginBottom: 24 }}>消费日历</Title>

      <Spin spinning={loading}>
        <Card>
          <Calendar
            dateCellRender={dateCellRender}
            onSelect={handleSelect}
            onPanelChange={handlePanelChange}
            fullscreen={true}
          />
        </Card>
      </Spin>

      {/* 当日消费明细弹窗 */}
      <Modal
        title={`${selectedDate} 消费明细`}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        footer={null}
        width={520}
        destroyOnClose
      >
        {selectedExpenses.length === 0 ? (
          <Empty description="当天没有消费记录" />
        ) : (
          <>
            <List
              dataSource={selectedExpenses}
              renderItem={(item) => (
                <List.Item style={{ padding: '10px 0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                    <div style={{ flex: 1 }}>
                      <Tag color={CATEGORY_COLORS[item.category] || '#8395a7'}>
                        {item.category} · {item.subcategory}
                      </Tag>
                      {item.note && (
                        <Text type="secondary" style={{ fontSize: 12, marginLeft: 4 }}>
                          {item.note}
                        </Text>
                      )}
                    </div>
                    <Text strong style={{ color: '#ff6b6b', fontSize: 15, whiteSpace: 'nowrap' }}>
                      -¥{item.amount.toFixed(2)}
                    </Text>
                  </div>
                </List.Item>
              )}
            />

            {/* 当日合计 */}
            <div style={{
              textAlign: 'right',
              marginTop: 12,
              borderTop: '1px solid #f0f0f0',
              paddingTop: 12
            }}>
              <Text style={{ fontSize: 14 }}>
                共 {selectedExpenses.length} 笔，当日合计：
                <Text strong style={{ color: '#ff6b6b', fontSize: 17, marginLeft: 4 }}>
                  ¥{modalTotal.toFixed(2)}
                </Text>
              </Text>
            </div>
          </>
        )}
      </Modal>
    </div>
  )
}
