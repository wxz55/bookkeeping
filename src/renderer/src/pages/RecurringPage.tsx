// src/renderer/src/pages/RecurringPage.tsx
import { useState, useEffect, useCallback } from 'react'
import {
  Typography,
  Card,
  Table,
  Tag,
  InputNumber,
  Button,
  Select,
  Input,
  Switch,
  Popconfirm,
  Spin,
  Empty,
  message,
  Space,
  Form
} from 'antd'
import { PlusOutlined, DeleteOutlined, EditOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { recurringApi } from '../api'
import { DEFAULT_CATEGORIES } from '../constants/categories'
import type { RecurringExpense } from '../types'

const { Title } = Typography

/** 周期类型选项 */
const CYCLE_OPTIONS = [
  { value: 'monthly', label: '每月' },
  { value: 'quarterly', label: '每季度' },
  { value: 'yearly', label: '每年' }
]

/** 格式化周期显示 */
function formatCycle(rec: RecurringExpense): string {
  const day = rec.day_of_cycle
  switch (rec.cycle) {
    case 'monthly':
      return `每月 ${day} 号`
    case 'quarterly':
      return `每季度 ${day} 号`
    case 'yearly': {
      // yearly 的月份取自 created_at
      const created = (rec as any).created_at
      if (created) {
        const m = parseInt(created.split('-')[1], 10)
        return `每年 ${m} 月 ${day} 日`
      }
      return `每年 ${day} 号`
    }
    default:
      return `${day} 号`
  }
}

/** 表格行数据（含下次到期日） */
interface RecurringRow extends RecurringExpense {
  nextDueDate: string | null
}

export default function RecurringPage(): JSX.Element {
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [rows, setRows] = useState<RecurringRow[]>([])
  const [editingId, setEditingId] = useState<number | null>(null)

  const [form] = Form.useForm()
  const [subcategories, setSubcategories] = useState<string[]>([])

  // --- 加载数据 ---
  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const all = await recurringApi.getAll()
      // 并行计算每条的下次到期日
      const enriched = await Promise.all(
        all.map(async (r) => {
          const nextDueDate = await recurringApi.nextDueDate(r)
          return { ...r, nextDueDate }
        })
      )
      setRows(enriched)
    } catch (err) {
      console.error('获取周期账单失败:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    const fetch = async (): Promise<void> => {
      setLoading(true)
      try {
        const all = await recurringApi.getAll()
        if (cancelled) return
        const enriched = await Promise.all(
          all.map(async (r) => {
            const nextDueDate = await recurringApi.nextDueDate(r)
            return { ...r, nextDueDate }
          })
        )
        if (!cancelled) setRows(enriched)
      } catch (err) {
        console.error('获取周期账单失败:', err)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetch()
    return () => { cancelled = true }
  }, [])

  // --- 大类变化 → 小类 ---
  const handleCategoryChange = (category: string): void => {
    const cat = DEFAULT_CATEGORIES.find(c => c.name === category)
    setSubcategories(cat ? cat.subcategories : [])
    form.setFieldValue('subcategory', undefined)
  }

  // --- 保存（新增或更新） ---
  const handleSave = async (): Promise<void> => {
    const values = await form.validateFields().catch(() => null)
    if (!values) return

    setSaving(true)
    try {
      const data = {
        amount: values.amount,
        category: values.category,
        subcategory: values.subcategory,
        cycle: values.cycle,
        day_of_cycle: values.day_of_cycle,
        note: values.note || ''
      }

      if (editingId !== null) {
        await recurringApi.update(editingId, data)
        message.success('周期账单已更新')
      } else {
        await recurringApi.add(data)
        message.success('周期账单已添加')
      }

      form.resetFields()
      form.setFieldsValue({ cycle: 'monthly' })
      setEditingId(null)
      setSubcategories([])
      await loadData()
    } catch (err) {
      console.error('保存周期账单失败:', err)
      message.error('保存失败，请重试')
    } finally {
      setSaving(false)
    }
  }

  // --- 编辑 ---
  const handleEdit = (rec: RecurringExpense): void => {
    setEditingId(rec.id)
    form.setFieldsValue({
      amount: rec.amount,
      category: rec.category,
      subcategory: rec.subcategory,
      cycle: rec.cycle,
      day_of_cycle: rec.day_of_cycle,
      note: rec.note || ''
    })
    const cat = DEFAULT_CATEGORIES.find(c => c.name === rec.category)
    setSubcategories(cat ? cat.subcategories : [])
  }

  // --- 取消编辑 ---
  const handleCancelEdit = (): void => {
    setEditingId(null)
    form.resetFields()
    form.setFieldsValue({ cycle: 'monthly' })
    setSubcategories([])
  }

  // --- 删除 ---
  const handleDelete = async (id: number): Promise<void> => {
    try {
      await recurringApi.delete(id)
      message.success('已删除')
      await loadData()
    } catch (err) {
      console.error('删除周期账单失败:', err)
      message.error('删除失败')
    }
  }

  // --- 切换启用 ---
  const handleToggle = async (id: number, enabled: boolean): Promise<void> => {
    try {
      await recurringApi.toggle(id, enabled)
      setRows(prev =>
        prev.map(r => (r.id === id ? { ...r, enabled } : r))
      )
    } catch (err) {
      console.error('切换状态失败:', err)
    }
  }

  // --- 表格列 ---
  const columns: ColumnsType<RecurringRow> = [
    {
      title: '分类',
      key: 'category',
      width: 150,
      render: (_, r) => {
        const cat = DEFAULT_CATEGORIES.find(c => c.name === r.category)
        return (
          <Tag>{cat ? `${cat.icon} ${r.category}` : r.category} · {r.subcategory}</Tag>
        )
      }
    },
    {
      title: '金额',
      dataIndex: 'amount',
      key: 'amount',
      width: 100,
      render: (v: number) => <span style={{ color: '#ff4d4f', fontWeight: 500 }}>¥{v.toFixed(2)}</span>
    },
    {
      title: '周期',
      key: 'cycle',
      width: 140,
      render: (_, r) => formatCycle(r)
    },
    {
      title: '下次执行',
      dataIndex: 'nextDueDate',
      key: 'nextDueDate',
      width: 120,
      render: (v: string | null) =>
        v ? <span style={{ color: '#1677ff' }}>{v}</span> : <span style={{ color: '#999' }}>—</span>
    },
    {
      title: '启用',
      key: 'enabled',
      width: 60,
      render: (_, r) => (
        <Switch
          size="small"
          checked={r.enabled}
          onChange={(checked) => handleToggle(r.id, checked)}
        />
      )
    },
    {
      title: '备注',
      dataIndex: 'note',
      key: 'note',
      ellipsis: true,
      width: 120,
      render: (v: string) => v || <span style={{ color: '#ccc' }}>—</span>
    },
    {
      title: '操作',
      key: 'actions',
      width: 120,
      render: (_, r) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleEdit(r)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定删除这条周期账单吗？"
            onConfirm={() => handleDelete(r.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ]

  return (
    <div style={{ padding: 24 }}>
      <Title level={4} style={{ marginBottom: 24 }}>🔄 周期账单</Title>

      <Spin spinning={loading}>
        {/* 添加/编辑表单 */}
        <Card
          title={editingId !== null ? '编辑周期账单' : '添加周期账单'}
          style={{ marginBottom: 24 }}
        >
          <Form
            form={form}
            layout="inline"
            initialValues={{ cycle: 'monthly' }}
            style={{ flexWrap: 'wrap', gap: 8 }}
          >
            <Form.Item
              name="amount"
              rules={[
                { required: true, message: '请输入金额' },
                { type: 'number', min: 0.01, message: '金额必须大于0' }
              ]}
            >
              <InputNumber
                prefix="¥"
                placeholder="金额"
                precision={2}
                min={0}
                style={{ width: 130 }}
              />
            </Form.Item>

            <Form.Item
              name="category"
              rules={[{ required: true, message: '请选择分类' }]}
            >
              <Select
                placeholder="选择大类"
                onChange={handleCategoryChange}
                style={{ width: 140 }}
                options={DEFAULT_CATEGORIES.map(c => ({
                  value: c.name,
                  label: `${c.icon} ${c.name}`
                }))}
              />
            </Form.Item>

            <Form.Item
              name="subcategory"
              rules={[{ required: true, message: '请选择细类' }]}
            >
              <Select
                placeholder="选择小类"
                disabled={subcategories.length === 0}
                style={{ width: 120 }}
                options={subcategories.map(s => ({ value: s, label: s }))}
              />
            </Form.Item>

            <Form.Item
              name="cycle"
              rules={[{ required: true, message: '请选择周期' }]}
            >
              <Select
                style={{ width: 110 }}
                options={CYCLE_OPTIONS}
              />
            </Form.Item>

            <Form.Item
              name="day_of_cycle"
              rules={[
                { required: true, message: '请输入' },
                { type: 'number', min: 1, max: 31, message: '1-31' }
              ]}
            >
              <InputNumber
                placeholder="几号"
                min={1}
                max={31}
                precision={0}
                style={{ width: 80 }}
                suffix="号"
              />
            </Form.Item>

            <Form.Item name="note">
              <Input
                placeholder="备注（选填）"
                maxLength={200}
                style={{ width: 160 }}
              />
            </Form.Item>

            <Form.Item>
              <Space>
                <Button
                  type="primary"
                  icon={<PlusOutlined />}
                  onClick={handleSave}
                  loading={saving}
                >
                  {editingId !== null ? '更新' : '添加'}
                </Button>
                {editingId !== null && (
                  <Button onClick={handleCancelEdit}>取消</Button>
                )}
              </Space>
            </Form.Item>
          </Form>
        </Card>

        {/* 周期账单列表 */}
        <Card title="周期账单列表">
          {rows.length === 0 ? (
            <Empty description="还没有周期账单，在上方添加吧" />
          ) : (
            <Table
              columns={columns}
              dataSource={rows}
              rowKey="id"
              pagination={{ pageSize: 10, showSizeChanger: false }}
              size="middle"
            />
          )}
          <div style={{ marginTop: 16, fontSize: 13, color: '#999' }}>
            💡 提示：下次打开应用时，到期的周期账单会自动生成记账记录。停用的账单不会生成。
          </div>
        </Card>
      </Spin>
    </div>
  )
}
