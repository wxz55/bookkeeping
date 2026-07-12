// src/renderer/src/pages/ExpenseList.tsx
import { useState, useEffect, useCallback } from 'react'
import { Typography, Table, Button, Popconfirm, Modal, Select, Tag, Space, message } from 'antd'
import { DeleteOutlined, EditOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { expenseApi } from '../api'
import { DEFAULT_CATEGORIES } from '../constants/categories'
import ExpenseForm from '../components/ExpenseForm'
import type { Expense } from '../types'

const { Title } = Typography

export default function ExpenseList(): JSX.Element {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [loading, setLoading] = useState(false)
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [filterCategory, setFilterCategory] = useState<string | undefined>(undefined)

  // 加载数据
  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const data = await expenseApi.getAll()
      setExpenses(data)
    } catch (err) {
      message.error('加载账单失败')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  // 删除
  const handleDelete = async (id: number): Promise<void> => {
    try {
      await expenseApi.delete(id)
      message.success('已删除')
      loadData()
    } catch (err) {
      message.error('删除失败')
    }
  }

  // 打开编辑弹窗
  const handleEdit = (expense: Expense): void => {
    setEditingExpense(expense)
    setIsModalOpen(true)
  }

  // 编辑保存成功
  const handleEditSuccess = (): void => {
    setIsModalOpen(false)
    setEditingExpense(null)
    loadData()
  }

  // 筛选后的数据
  const filteredExpenses = filterCategory
    ? expenses.filter(e => e.category === filterCategory)
    : expenses

  // 表格列定义
  const columns: ColumnsType<Expense> = [
    {
      title: '日期',
      dataIndex: 'date',
      key: 'date',
      width: 120,
      sorter: (a, b) => a.date.localeCompare(b.date),
      defaultSortOrder: 'descend',
      render: (date: string) => <span>{date}</span>
    },
    {
      title: '分类',
      key: 'category',
      width: 180,
      render: (_, record) => (
        <span>
          <Tag color="blue">{record.category}</Tag>
          <span style={{ fontSize: 12, color: '#999' }}>{record.subcategory}</span>
        </span>
      )
    },
    {
      title: '金额',
      dataIndex: 'amount',
      key: 'amount',
      width: 120,
      sorter: (a, b) => a.amount - b.amount,
      render: (amount: number) => (
        <span style={{ color: '#ff4d4f', fontWeight: 'bold' }}>
          ¥{amount.toFixed(2)}
        </span>
      )
    },
    {
      title: '备注',
      dataIndex: 'note',
      key: 'note',
      ellipsis: true,
      render: (note: string) => note || <span style={{ color: '#ccc' }}>-</span>
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定删除这条记录？"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button type="link" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ]

  return (
    <div>
      <Title level={3} style={{ marginBottom: 24 }}>📋 账单列表</Title>

      {/* 顶部操作栏 */}
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
        <Space>
          <Select
            placeholder="按分类筛选"
            allowClear
            style={{ width: 160 }}
            value={filterCategory}
            onChange={setFilterCategory}
            options={DEFAULT_CATEGORIES.map(c => ({
              value: c.name,
              label: `${c.icon} ${c.name}`
            }))}
          />
        </Space>
        <Button onClick={loadData}>刷新</Button>
      </div>

      {/* 账单表格 */}
      <Table
        columns={columns}
        dataSource={filteredExpenses}
        rowKey="id"
        loading={loading}
        pagination={{
          pageSize: 20,
          showTotal: (total) => `共 ${total} 条记录`,
          showSizeChanger: true,
          pageSizeOptions: ['10', '20', '50']
        }}
        locale={{ emptyText: '还没有记账记录，去记一笔吧！' }}
      />

      {/* 编辑弹窗 */}
      <Modal
        title="编辑记账"
        open={isModalOpen}
        onCancel={() => { setIsModalOpen(false); setEditingExpense(null) }}
        footer={null}
        destroyOnClose
        width={520}
      >
        {editingExpense && (
          <ExpenseForm expense={editingExpense} onSuccess={handleEditSuccess} />
        )}
      </Modal>
    </div>
  )
}
