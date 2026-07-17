# 📝 随时随记

一款简洁好用的个人记账桌面应用，支持 Windows 和 macOS。

## ✨ 功能

- **记一笔** — 快速记录支出，支持金额、分类、日期、备注
- **账单列表** — 查看、筛选、搜索、编辑、删除所有记录
- **统计分析** — 饼图、柱状图、折线图多维度分析消费习惯
- **消费日历** — 日历视图查看每日支出，颜色深浅显示消费高低
- **预算管理** — 设定月度预算，进度条直观展示，超支自动预警
- **周期账单** — 固定支出（房租、订阅等）到期自动记账
- **数据导出** — 一键导出 Excel / CSV，支持按日期范围筛选
- **设置** — 数据导出 + 关于应用

### 消费分类

> 餐饮食品 · 交通出行 · 购物消费 · 住房居家 · 娱乐休闲 · 医疗健康 · 教育学习 · 人情往来 · 通讯订阅 · 金融保险 · 其他支出

## 🛠 技术栈

| 技术 | 用途 |
|------|------|
| [Electron](https://www.electronjs.org/) | 桌面应用框架 |
| [React](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) | 前端界面 |
| [Ant Design](https://ant.design/) | UI 组件库 |
| [ECharts](https://echarts.apache.org/) | 图表可视化 |
| [better-sqlite3](https://github.com/WiseLibs/better-sqlite3) | 本地数据库 |
| [xlsx](https://sheetjs.com/) | Excel/CSV 导出 |

## 🚀 本地运行

### 前提

- [Node.js](https://nodejs.org/) 18 或以上版本
- npm（随 Node.js 一起安装）

### 安装依赖

```bash
npm install
```

### 启动开发模式

```bash
npm run dev
```

开发模式下 Electron 窗口会自动打开，支持热更新。

### 构建生产版本

```bash
npm run build
```

构建产物在 `out/` 目录下。

## 📁 项目结构

```
├── src/
│   ├── main/          # Electron 主进程（数据库、IPC、导出）
│   ├── preload/       # 预加载脚本（安全桥接）
│   └── renderer/      # 渲染进程（React 页面和组件）
│       ├── api/       # 前端 API 封装
│       ├── components/# 通用组件（侧边栏、布局）
│       ├── pages/     # 各页面
│       └── styles/    # 全局样式
├── docs/              # 产品设计文档
├── package.json
└── README.md
```

## 📄 开源协议

MIT License
