// src/renderer/src/components/AppLayout.tsx
import { Layout } from 'antd'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'

const { Sider, Content } = Layout

export default function AppLayout(): JSX.Element {
  return (
    <Layout style={{ height: '100vh' }}>
      <Sider
        width={200}
        style={{
          background: '#fff',
          borderRight: '1px solid #f0f0f0'
        }}
      >
        <Sidebar />
      </Sider>
      <Layout>
        <Content style={{
          padding: 24,
          overflow: 'auto',
          background: '#f5f5f5'
        }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  )
}
