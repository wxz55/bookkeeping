// src/renderer/src/components/DailyLineChart.tsx
import { useRef, useEffect } from 'react'
import * as echarts from 'echarts/core'
import { LineChart } from 'echarts/charts'
import { TitleComponent, TooltipComponent, GridComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import type { DailySummary } from '../types'

// 按需注册 ECharts 组件
echarts.use([LineChart, TitleComponent, TooltipComponent, GridComponent, CanvasRenderer])

interface Props {
  data: DailySummary[]
}

export default function DailyLineChart({ data }: Props): JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<echarts.ECharts | null>(null)

  // 初始化图表实例
  useEffect(() => {
    if (!containerRef.current) return

    chartRef.current = echarts.init(containerRef.current)

    const handleResize = (): void => { chartRef.current?.resize() }
    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      chartRef.current?.dispose()
      chartRef.current = null
    }
  }, [])

  // 更新图表数据
  useEffect(() => {
    if (!chartRef.current) return

    if (data.length === 0) {
      chartRef.current.setOption({
        title: {
          text: '暂无数据',
          left: 'center',
          top: 'center',
          textStyle: { color: '#999', fontSize: 16, fontWeight: 'normal' }
        }
      }, true)
      return
    }

    // 将日期 "YYYY-MM-DD" 格式化为 "MM-DD" 作为横轴标签
    const dates = data.map(d => d.date.substring(5))
    const totals = data.map(d => Math.round(d.total * 100) / 100)

    chartRef.current.setOption(
      {
        tooltip: {
          trigger: 'axis',
          formatter: (params: any) => {
            const item = params[0]
            return `${item.axisValue}<br/>支出：¥${item.value}`
          }
        },
        grid: {
          left: 50,
          right: 20,
          top: 30,
          bottom: 30
        },
        xAxis: {
          type: 'category',
          data: dates,
          axisLabel: {
            fontSize: 12,
            // 如果数据点多，间隔显示标签避免拥挤
            interval: Math.max(0, Math.floor(dates.length / 10) - 1)
          },
          boundaryGap: false
        },
        yAxis: {
          type: 'value',
          axisLabel: {
            fontSize: 12,
            formatter: (val: number) => `¥${val}`
          }
        },
        series: [
          {
            type: 'line',
            data: totals,
            smooth: true,
            symbol: 'circle',
            symbolSize: dates.length > 60 ? 2 : 6,
            lineStyle: { color: '#54a0ff', width: 2 },
            itemStyle: { color: '#54a0ff' },
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: 'rgba(84, 160, 255, 0.3)' },
                { offset: 1, color: 'rgba(84, 160, 255, 0.02)' }
              ])
            }
          }
        ]
      },
      true
    )
  }, [data])

  return <div ref={containerRef} style={{ width: '100%', height: 350 }} />
}
