// src/renderer/src/pages/SettingsPage.tsx
import { useState } from 'react'
import {
  Typography,
  Card,
  Button,
  DatePicker,
  Space,
  Divider,
  message,
  Descriptions,
  Tag
} from 'antd'
import {
  DownloadOutlined,
  FileExcelOutlined,
  FileTextOutlined,
  InfoCircleOutlined
} from '@ant-design/icons'
import { settingsApi } from '../api'

const { Title, Text } = Typography
const { RangePicker } = DatePicker

export default function SettingsPage(): JSX.Element {
  const [dateRange, setDateRange] = useState<[string, string] | null>(null)
  const [exporting, setExporting] = useState(false)

  /** 执行导出 */
  const handleExport = async (format: 'xlsx' | 'csv'): Promise<void> => {
    setExporting(true)
    try {
      const options: { format: 'xlsx' | 'csv'; startDate?: string; endDate?: string } = { format }
      if (dateRange) {
        options.startDate = dateRange[0]
        options.endDate = dateRange[1]
      }
      const result = await settingsApi.exportData(options)
      if (result.success) {
        message.success(`导出成功！文件已保存到：${result.filePath}`)
      } else {
        if (result.error !== '已取消') {
          message.error(result.error || '导出失败')
        }
      }
    } catch (err) {
      console.error('导出失败:', err)
      message.error('导出失败，请重试')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div style={{ padding: 24 }}>
      <Title level={4} style={{ marginBottom: 24 }}>⚙️ 设置</Title>

      {/* 数据导出 */}
      <Card title="📤 数据导出" style={{ marginBottom: 24 }}>
        <div style={{ marginBottom: 16 }}>
          <Text style={{ color: '#666', fontSize: 13 }}>
            选择导出格式，可选的时间范围。不选时间范围则导出全部数据。
          </Text>
        </div>

        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <div>
            <Text style={{ marginRight: 8 }}>时间范围（可选）：</Text>
            <RangePicker
              onChange={(_, dateStrings) => {
                if (dateStrings[0] && dateStrings[1]) {
                  setDateRange([dateStrings[0], dateStrings[1]])
                } else {
                  setDateRange(null)
                }
              }}
              placeholder={['开始日期', '结束日期']}
              style={{ width: 260 }}
            />
          </div>

          <Space size="middle">
            <Button
              type="primary"
              icon={<FileExcelOutlined />}
              onClick={() => handleExport('xlsx')}
              loading={exporting}
              size="large"
            >
              导出 Excel (.xlsx)
            </Button>
            <Button
              icon={<FileTextOutlined />}
              onClick={() => handleExport('csv')}
              loading={exporting}
              size="large"
            >
              导出 CSV (.csv)
            </Button>
          </Space>

          <div style={{
            background: '#f6f8fa',
            padding: '12px 16px',
            borderRadius: 6,
            fontSize: 12,
            color: '#888',
            maxWidth: 500
          }}>
            💡 提示：Excel 格式可以用 Microsoft Excel、WPS 或 Numbers 打开；
            CSV 格式更通用，几乎所有表格软件都支持。
            导出的文件使用 UTF-8 编码，包含中文列名。
          </div>
        </Space>
      </Card>

      {/* 关于应用 */}
      <Card title="ℹ️ 关于应用">
        <Descriptions column={1} size="small" labelStyle={{ width: 80, color: '#666' }}>
          <Descriptions.Item label="应用名称">随时随记</Descriptions.Item>
          <Descriptions.Item label="版本号">
            <Tag color="blue">v1.0.0</Tag>
          </Descriptions.Item>
          <Descriptions.Item label="简介">
            一款简洁好用的个人记账桌面应用，支持快速记账、统计分析、预算管理和数据导出。
          </Descriptions.Item>
          <Descriptions.Item label="技术栈">
            Electron + React + Ant Design + ECharts + SQLite
          </Descriptions.Item>
        </Descriptions>
      </Card>
    </div>
  )
}
