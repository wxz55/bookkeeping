// src/renderer/src/components/ExpenseForm.tsx
import { useState, useEffect } from 'react'
import { Form, Select, InputNumber, Input, DatePicker, Button, message, Space } from 'antd'
import dayjs from 'dayjs'
import { DEFAULT_CATEGORIES } from '../constants/categories'
import { expenseApi } from '../api'
import type { Expense, ExpenseInput } from '../types'

interface ExpenseFormProps {
  expense?: Expense
  onSuccess?: () => void
}

export default function ExpenseForm({ expense, onSuccess }: ExpenseFormProps): JSX.Element {
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [subcategories, setSubcategories] = useState<string[]>([])

  const isEdit = !!expense

  // 大类变化时，更新小类选项
  const handleCategoryChange = (category: string): void => {
    const cat = DEFAULT_CATEGORIES.find(c => c.name === category)
    setSubcategories(cat ? cat.subcategories : [])
    form.setFieldValue('subcategory', undefined)
  }

  // 编辑模式：预填表单数据
  useEffect(() => {
    if (expense) {
      form.setFieldsValue({
        amount: expense.amount,
        category: expense.category,
        subcategory: expense.subcategory,
        date: dayjs(expense.date),
        note: expense.note || ''
      })
      handleCategoryChange(expense.category)
    }
  }, [expense])

  // 提交表单
  const handleSubmit = async (values: any): Promise<void> => {
    const data: ExpenseInput = {
      amount: values.amount,
      category: values.category,
      subcategory: values.subcategory,
      date: values.date.format('YYYY-MM-DD'),
      note: values.note || ''
    }

    setLoading(true)
    try {
      if (isEdit && expense) {
        await expenseApi.update(expense.id, data)
        message.success('已更新')
      } else {
        await expenseApi.add(data)
        message.success('记账成功！')
        form.resetFields()
        // 重置日期为今天
        form.setFieldValue('date', dayjs())
      }
      onSuccess?.()
    } catch (err) {
      message.error('操作失败，请重试')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Form
      form={form}
      layout="vertical"
      onFinish={handleSubmit}
      initialValues={{
        date: dayjs(),
        amount: undefined
      }}
      style={{ maxWidth: 500 }}
    >
      <Form.Item
        name="amount"
        label="金额（元）"
        rules={[
          { required: true, message: '请输入金额' },
          { type: 'number', min: 0.01, message: '金额必须大于0' }
        ]}
      >
        <InputNumber
          prefix="¥"
          placeholder="0.00"
          precision={2}
          style={{ width: '100%' }}
          size="large"
          stringMode={false}
        />
      </Form.Item>

      <Form.Item
        name="category"
        label="消费分类"
        rules={[{ required: true, message: '请选择消费分类' }]}
      >
        <Select
          placeholder="选择大类"
          onChange={handleCategoryChange}
          size="large"
          options={DEFAULT_CATEGORIES.map(c => ({
            value: c.name,
            label: `${c.icon} ${c.name}`
          }))}
        />
      </Form.Item>

      <Form.Item
        name="subcategory"
        label="消费细类"
        rules={[{ required: true, message: '请选择消费细类' }]}
      >
        <Select
          placeholder="选择小类"
          size="large"
          disabled={subcategories.length === 0}
          options={subcategories.map(s => ({ value: s, label: s }))}
        />
      </Form.Item>

      <Form.Item
        name="date"
        label="日期"
        rules={[{ required: true, message: '请选择日期' }]}
      >
        <DatePicker
          style={{ width: '100%' }}
          size="large"
          format="YYYY-MM-DD"
        />
      </Form.Item>

      <Form.Item
        name="note"
        label="备注（选填）"
      >
        <Input.TextArea
          placeholder="写点什么..."
          maxLength={200}
          showCount
          rows={3}
        />
      </Form.Item>

      <Form.Item>
        <Space>
          <Button
            type="primary"
            htmlType="submit"
            loading={loading}
            size="large"
          >
            {isEdit ? '保存修改' : '记一笔'}
          </Button>
          {!isEdit && (
            <Button
              onClick={() => form.resetFields()}
              size="large"
            >
              重置
            </Button>
          )}
        </Space>
      </Form.Item>
    </Form>
  )
}
