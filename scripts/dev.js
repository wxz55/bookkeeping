// scripts/dev.js — 清除 ELECTRON_RUN_AS_NODE 后启动 electron-vite dev
const { spawn } = require('child_process')
const path = require('path')

// 删除问题环境变量
delete process.env.ELECTRON_RUN_AS_NODE

const projectRoot = path.join(__dirname, '..')
const electronViteBin = path.join(projectRoot, 'node_modules', 'electron-vite', 'bin', 'electron-vite.js')

const child = spawn('node', [electronViteBin, 'dev'], {
  stdio: 'inherit',
  env: process.env,
  cwd: projectRoot
})

child.on('close', (code) => process.exit(code || 0))
child.on('error', (err) => {
  console.error('启动失败:', err.message)
  process.exit(1)
})
