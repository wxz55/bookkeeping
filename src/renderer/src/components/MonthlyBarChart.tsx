// src/renderer/src/components/MonthlyBarChart.tsx
import { useRef, useEffect } from 'react'
import * as echarts from 'echarts/core'
import { BarChart } from 'echarts/charts'
import { TitleComponent, TooltipComponent, GridComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import type { MonthlySummary } from '../types'

// 按需注册 ECharts 组件
echarts.use([BarChart, TitleComponent, TooltipComponent, GridComponent, CanvasRenderer])

interface Props {
  data: MonthlySummary[]
}

export default function MonthlyBarChart({ data }: Props): JSX.Element {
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

    const months = data.map(d => `${d.month}月`)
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
          data: months,
          axisLabel: { fontSize: 12 },
          axisTick: { alignWithLabel: true }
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
            type: 'bar',
            data: totals,
            itemStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: '#54a0ff' },
                { offset: 1, color: '#5f27cd' }
              ]),
              borderRadius: [6, 6, 0, 0]
            },
            emphasis: {
              itemStyle: {
                color: '#ff6b6b'
              }
            },
            barMaxWidth: 40
          }
        ]
      },
      true
    )
  }, [data])

  return <div ref={containerRef} style={{ width: '100%', height: 350 }} />
}
