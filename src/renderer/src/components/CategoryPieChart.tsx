// src/renderer/src/components/CategoryPieChart.tsx
import { useRef, useEffect } from 'react'
import * as echarts from 'echarts/core'
import { PieChart } from 'echarts/charts'
import { TitleComponent, TooltipComponent, LegendComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import type { CategorySummary } from '../types'

// 按需注册 ECharts 组件，减小打包体积
echarts.use([PieChart, TitleComponent, TooltipComponent, LegendComponent, CanvasRenderer])

/** 11 个分类对应的饼图颜色 */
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

interface Props {
  data: CategorySummary[]
}

export default function CategoryPieChart({ data }: Props): JSX.Element {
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

    const items = data
      .filter(d => d.total > 0)
      .map(d => ({
        name: d.category,
        value: Math.round(d.total * 100) / 100  // 保留两位小数
      }))

    // 如果没有数据，显示空状态
    if (items.length === 0) {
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

    chartRef.current.setOption(
      {
        tooltip: {
          trigger: 'item',
          formatter: '{b}: ¥{c} ({d}%)'
        },
        legend: {
          type: 'scroll',
          orient: 'vertical',
          right: 10,
          top: 20,
          bottom: 20,
          itemWidth: 12,
          itemHeight: 12,
          textStyle: { fontSize: 12 }
        },
        series: [
          {
            type: 'pie',
            radius: ['45%', '70%'],
            center: ['40%', '50%'],
            avoidLabelOverlap: false,
            itemStyle: {
              borderRadius: 4,
              borderColor: '#fff',
              borderWidth: 2
            },
            label: {
              show: false
            },
            emphasis: {
              label: {
                show: true,
                fontSize: 16,
                fontWeight: 'bold'
              }
            },
            data: items.map(item => ({
              ...item,
              itemStyle: { color: CATEGORY_COLORS[item.name] || '#8395a7' }
            }))
          }
        ]
      },
      true // notMerge: 每次都完整替换配置
    )
  }, [data])

  return <div ref={containerRef} style={{ width: '100%', height: 350 }} />
}
