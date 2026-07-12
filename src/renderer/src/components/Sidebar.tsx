// src/renderer/src/components/Sidebar.tsx
import { useNavigate, useLocation } from 'react-router-dom'
import { Menu } from 'antd'
import {
  HomeOutlined,
  EditOutlined,
  UnorderedListOutlined,
  PieChartOutlined,
  CalendarOutlined,
  DollarOutlined,
  SyncOutlined,
  SettingOutlined
} from '@ant-design/icons'

const menuItems = [
  { key: '/', icon: <HomeOutlined />, label: '首页概览' },
  { key: '/add', icon: <EditOutlined />, label: '记一笔' },
  { key: '/list', icon: <UnorderedListOutlined />, label: '账单列表' },
  { key: '/stats', icon: <PieChartOutlined />, label: '统计分析', disabled: true },
  { key: '/calendar', icon: <CalendarOutlined />, label: '消费日历', disabled: true },
  { key: '/budget', icon: <DollarOutlined />, label: '预算管理', disabled: true },
  { key: '/recurring', icon: <SyncOutlined />, label: '周期账单', disabled: true },
  { key: '/settings', icon: <SettingOutlined />, label: '设置', disabled: true }
]

export default function Sidebar(): JSX.Element {
  const navigate = useNavigate()
  const location = useLocation()

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Logo 区域 */}
      <div style={{
        height: 64,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderBottom: '1px solid #f0f0f0'
      }}>
        <span style={{ fontSize: 18, fontWeight: 'bold', color: '#1677ff' }}>
          📝 随时随记
        </span>
      </div>

      {/* 导航菜单 */}
      <Menu
        mode="inline"
        selectedKeys={[location.pathname]}
        items={menuItems}
        onClick={({ key }) => navigate(key)}
        style={{ flex: 1, borderRight: 0 }}
      />
    </div>
  )
}
