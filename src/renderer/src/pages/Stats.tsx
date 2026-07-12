// src/renderer/src/pages/Stats.tsx
import { useState, useMemo, useCallback, useEffect } from 'react'
import { Card, Segmented, DatePicker, Space, Typography, Spin } from 'antd'
import dayjs, { type Dayjs } from 'dayjs'
import type { SegmentedValue } from 'antd/es/segmented'
import { statsApi } from '../api'
import type { CategorySummary, MonthlySummary, DailySummary } from '../types'
import CategoryPieChart from '../components/CategoryPieChart'
import MonthlyBarChart from '../components/MonthlyBarChart'
import DailyLineChart from '../components/DailyLineChart'

const { RangePicker } = DatePicker
const { Title } = Typography

/** 预设时间范围选项 */
const TIME_RANGES = [
  { label: '本月', value: 'thisMonth' },
  { label: '近3个月', value: '3months' },
  { label: '近6个月', value: '6months' },
  { label: '近1年', value: '12months' },
  { label: '自定义', value: 'custom' }
] as const

type TimeRangeValue = typeof TIME_RANGES[number]['value']

/**
 * 根据预设值计算起止日期
 * 返回 { startDate: 'YYYY-MM-DD', endDate: 'YYYY-MM-DD' }
 */
function getDateRange(value: TimeRangeValue): { startDate: string; endDate: string } {
  const today = dayjs()
  const endDate = today.format('YYYY-MM-DD')

  switch (value) {
    case 'thisMonth':
      return { startDate: today.startOf('month').format('YYYY-MM-DD'), endDate }
    case '3months':
      return { startDate: today.subtract(3, 'month').format('YYYY-MM-DD'), endDate }
    case '6months':
      return { startDate: today.subtract(6, 'month').format('YYYY-MM-DD'), endDate }
    case '12months':
      return { startDate: today.subtract(12, 'month').format('YYYY-MM-DD'), endDate }
    default:
      return { startDate: today.format('YYYY-MM-DD'), endDate }
  }
}

export default function Stats(): JSX.Element {
  const [timeRange, setTimeRange] = useState<TimeRangeValue>('thisMonth')
  // 自定义日期范围（仅当 timeRange === 'custom' 时生效）
  const [customRange, setCustomRange] = useState<[Dayjs, Dayjs] | null>(null)

  // 统计数据状态
  const [loading, setLoading] = useState(false)
  const [categoryData, setCategoryData] = useState<CategorySummary[]>([])
  const [monthlyData, setMonthlyData] = useState<MonthlySummary[]>([])
  const [dailyData, setDailyData] = useState<DailySummary[]>([])

  // 计算实际的起止日期
  const dateRange = useMemo<{ startDate: string; endDate: string }>(() => {
    if (timeRange === 'custom' && customRange) {
      return {
        startDate: customRange[0].format('YYYY-MM-DD'),
        endDate: customRange[1].format('YYYY-MM-DD')
      }
    }
    return getDateRange(timeRange)
  }, [timeRange, customRange])

  // 当时间范围变化时，查询统计数据
  useEffect(() => {
    let cancelled = false

    async function fetchData(): Promise<void> {
      setLoading(true)
      try {
        const [category, monthly, daily] = await Promise.all([
          statsApi.getCategorySummary(dateRange.startDate, dateRange.endDate),
          statsApi.getMonthlySummary(dateRange.startDate, dateRange.endDate),
          statsApi.getDailySummary(dateRange.startDate, dateRange.endDate)
        ])
        if (!cancelled) {
          setCategoryData(category)
          setMonthlyData(monthly)
          setDailyData(daily)
        }
      } catch (err) {
        console.error('获取统计数据失败:', err)
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    fetchData()
    return () => { cancelled = true }
  }, [dateRange])

  const handleTimeRangeChange = useCallback((val: SegmentedValue) => {
    setTimeRange(val as TimeRangeValue)
    if (val !== 'custom') {
      setCustomRange(null)
    }
  }, [])

  const handleCustomRangeChange = useCallback((dates: [Dayjs | null, Dayjs | null] | null) => {
    if (dates && dates[0] && dates[1]) {
      setCustomRange([dates[0], dates[1]])
    }
  }, [])

  return (
    <div style={{ padding: 24 }}>
      {/* 标题 */}
      <Title level={4} style={{ marginBottom: 24 }}>统计分析</Title>

      {/* 时间范围切换器 */}
      <Card style={{ marginBottom: 24 }}>
        <Space size="middle" align="center" wrap>
          <span style={{ color: '#666' }}>时间范围：</span>
          <Segmented
            options={[...TIME_RANGES]}
            value={timeRange}
            onChange={handleTimeRangeChange}
          />
          {timeRange === 'custom' && (
            <RangePicker
              value={customRange}
              onChange={handleCustomRangeChange}
              placeholder={['开始日期', '结束日期']}
              maxDate={dayjs()}
              style={{ marginLeft: 8 }}
            />
          )}
        </Space>
        <div style={{ marginTop: 12, color: '#999', fontSize: 13 }}>
          当前统计范围：{dateRange.startDate} 至 {dateRange.endDate}
        </div>
      </Card>

      {/* 图表区域 */}
      <Spin spinning={loading}>
        {/* 饼图 + 柱状图并排 */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 24 }}>
          <Card title="分类支出占比">
            <CategoryPieChart data={categoryData} />
          </Card>
          <Card title="月度支出对比">
            <MonthlyBarChart data={monthlyData} />
          </Card>
        </div>

        {/* 折线图：单独一行 */}
        <Card title="消费趋势">
          <DailyLineChart data={dailyData} />
        </Card>
      </Spin>
    </div>
  )
}
