// src/renderer/src/pages/SnakeGame.tsx
import { useRef, useEffect, useState, useCallback } from 'react'
import { Typography, Card, Button, Space, Tag, Statistic } from 'antd'
import { TrophyOutlined } from '@ant-design/icons'

const { Title, Text } = Typography

// ---- 游戏常量 ----
const CELL = 20        // 每格像素
const COLS = 30        // 列数（宽 600px）
const ROWS = 25        // 行数（高 500px）
const BASE_SPEED = 130 // 基础移动间隔（毫秒），越小越快

type Pos = { x: number; y: number }
type Dir = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT'

/** 初始化蛇：4 节，居中，朝右 */
function initSnake(): Pos[] {
  const cx = Math.floor(COLS / 2)
  const cy = Math.floor(ROWS / 2)
  return [
    { x: cx, y: cy },
    { x: cx - 1, y: cy },
    { x: cx - 2, y: cy },
    { x: cx - 3, y: cy }
  ]
}

/** 随机食物坐标（避开蛇身） */
function randomFood(snake: Pos[]): Pos {
  const set = new Set(snake.map(p => `${p.x},${p.y}`))
  let pos: Pos
  do {
    pos = {
      x: Math.floor(Math.random() * COLS),
      y: Math.floor(Math.random() * ROWS)
    }
  } while (set.has(`${pos.x},${pos.y}`))
  return pos
}

/** 方向对应的单步位移 */
const DELTA: Record<Dir, Pos> = {
  UP: { x: 0, y: -1 },
  DOWN: { x: 0, y: 1 },
  LEFT: { x: -1, y: 0 },
  RIGHT: { x: 1, y: 0 }
}

export default function SnakeGame(): JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  // 游戏状态：playing | paused | gameover
  const [status, setStatus] = useState<'playing' | 'paused' | 'gameover'>('playing')
  const [score, setScore] = useState(0)

  // 用 ref 存储可变数据，避免闭包过期
  const snakeRef = useRef<Pos[]>(initSnake())
  const foodRef = useRef<Pos>(randomFood(snakeRef.current))
  const dirRef = useRef<Dir>('RIGHT')
  const nextDirRef = useRef<Dir>('RIGHT') // 缓冲，防止同帧反向
  const statusRef = useRef<'playing' | 'paused' | 'gameover'>('playing') // tick 中读取，避免闭包
  const speedRef = useRef<number>(BASE_SPEED) // 当前速度，用于暂停恢复
  const timerRef = useRef<number | null>(null) // 浏览器中 setInterval 返回 number

  // ---- 绘制 ----
  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const snake = snakeRef.current
    const food = foodRef.current

    // 背景
    ctx.fillStyle = '#1a1a2e'
    ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL)

    // 网格线
    ctx.strokeStyle = '#16213e'
    ctx.lineWidth = 0.5
    for (let x = 0; x <= COLS; x++) {
      ctx.beginPath(); ctx.moveTo(x * CELL, 0); ctx.lineTo(x * CELL, ROWS * CELL); ctx.stroke()
    }
    for (let y = 0; y <= ROWS; y++) {
      ctx.beginPath(); ctx.moveTo(0, y * CELL); ctx.lineTo(COLS * CELL, y * CELL); ctx.stroke()
    }

    // 食物（红色圆点 + 光晕）
    ctx.save()
    ctx.shadowColor = '#ff4757'; ctx.shadowBlur = 10
    ctx.fillStyle = '#ff4757'
    ctx.beginPath()
    ctx.arc(food.x * CELL + CELL / 2, food.y * CELL + CELL / 2, CELL / 2 - 2, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()

    // 蛇身
    snake.forEach((p, i) => {
      const isHead = i === 0
      ctx.fillStyle = isHead ? '#2ed573' : '#7bed9f'
      const pad = 1
      ctx.beginPath()
      ctx.roundRect(p.x * CELL + pad, p.y * CELL + pad, CELL - pad * 2, CELL - pad * 2, 4)
      ctx.fill()

      // 蛇头加眼睛
      if (isHead) {
        ctx.fillStyle = '#fff'
        const ex = p.x * CELL + CELL / 2
        const ey = p.y * CELL + CELL / 2
        ctx.beginPath(); ctx.arc(ex - 3, ey - 2, 2, 0, Math.PI * 2); ctx.fill()
        ctx.beginPath(); ctx.arc(ex + 3, ey - 2, 2, 0, Math.PI * 2); ctx.fill()
      }
    })
  }, [])

  // ---- 游戏主循环 ----
  const tick = useCallback(() => {
    // 暂停或结束时，跳过移动
    if (statusRef.current !== 'playing') return

    dirRef.current = nextDirRef.current
    const dir = dirRef.current
    const snake = snakeRef.current
    const delta = DELTA[dir]

    const head = snake[0]
    const newHead: Pos = { x: head.x + delta.x, y: head.y + delta.y }

    // 碰撞墙壁 → 游戏结束，立即停止定时器
    if (newHead.x < 0 || newHead.x >= COLS || newHead.y < 0 || newHead.y >= ROWS) {
      if (timerRef.current !== null) { window.clearInterval(timerRef.current); timerRef.current = null }
      statusRef.current = 'gameover'
      setStatus('gameover')
      draw()
      return
    }

    // 碰撞自身（除了尾巴，因为下一步尾巴会移走）→ 游戏结束，立即停止定时器
    if (snake.slice(0, -1).some(p => p.x === newHead.x && p.y === newHead.y)) {
      if (timerRef.current !== null) { window.clearInterval(timerRef.current); timerRef.current = null }
      statusRef.current = 'gameover'
      setStatus('gameover')
      draw()
      return
    }

    // 移动：头部加新节点
    const newSnake = [newHead, ...snake]

    // 检查是否吃到食物
    if (newHead.x === foodRef.current.x && newHead.y === foodRef.current.y) {
      // 吃到：保留尾巴（等于加长），生成新食物
      foodRef.current = randomFood(newSnake)
      setScore(s => s + 10)
    } else {
      // 没吃到：去掉尾巴
      newSnake.pop()
    }

    snakeRef.current = newSnake
    draw()
  }, [draw])

  // ---- 根据分数调整速度（从 setScore 中提取，保持状态更新纯净） ----
  useEffect(() => {
    if (score > 0 && score % 50 === 0 && timerRef.current !== null && statusRef.current === 'playing') {
      window.clearInterval(timerRef.current)
      const speed = Math.max(60, BASE_SPEED - Math.floor(score / 50) * 10)
      speedRef.current = speed
      timerRef.current = window.setInterval(tick, speed)
    }
  }, [score, tick])

  // ---- 开始 / 重新开始 ----
  const startGame = useCallback(() => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current)
    snakeRef.current = initSnake()
    foodRef.current = randomFood(snakeRef.current)
    dirRef.current = 'RIGHT'
    nextDirRef.current = 'RIGHT'
    statusRef.current = 'playing'
    speedRef.current = BASE_SPEED
    setScore(0)
    setStatus('playing')
    draw()
    timerRef.current = window.setInterval(tick, BASE_SPEED)
  }, [tick, draw])

  // ---- 键盘监听（方向键、WASD、空格合并为一个处理器） ----
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      // 阻止方向键和空格滚动页面
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault()
      }

      // 空格键：暂停 / 继续
      if (e.key === ' ') {
        if (statusRef.current === 'playing') {
          // 暂停：停止定时器
          if (timerRef.current !== null) { window.clearInterval(timerRef.current); timerRef.current = null }
          statusRef.current = 'paused'
          setStatus('paused')
        } else if (statusRef.current === 'paused') {
          // 继续：恢复定时器，保持当前速度
          statusRef.current = 'playing'
          setStatus('playing')
          timerRef.current = window.setInterval(tick, speedRef.current)
        }
        // gameover 时空格不做任何事，需点击按钮
        return
      }

      // 方向键 / WASD
      const map: Record<string, Dir> = {
        ArrowUp: 'UP', w: 'UP', W: 'UP',
        ArrowDown: 'DOWN', s: 'DOWN', S: 'DOWN',
        ArrowLeft: 'LEFT', a: 'LEFT', A: 'LEFT',
        ArrowRight: 'RIGHT', d: 'RIGHT', D: 'RIGHT'
      }

      const next = map[e.key]
      if (!next) return

      const current = dirRef.current
      // 禁止反向（不能从 LEFT 直接变 RIGHT）
      const reverse: Record<Dir, Dir> = { UP: 'DOWN', DOWN: 'UP', LEFT: 'RIGHT', RIGHT: 'LEFT' }
      if (reverse[current] === next) return

      nextDirRef.current = next
    }

    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [tick])

  // 启动 & 清理（仅首次挂载）
  useEffect(() => {
    startGame()
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div style={{ padding: 24 }}>
      {/* 顶部信息栏 */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>🐍 贪吃蛇</Title>
        <Space size="large">
          <Statistic
            title="得分"
            value={score}
            prefix={<TrophyOutlined />}
            valueStyle={{ color: '#2ed573', fontSize: 24 }}
          />
          {status === 'gameover' && <Tag color="red">游戏结束</Tag>}
          {status === 'paused' && <Tag color="orange">已暂停</Tag>}
        </Space>
      </div>

      {/* 游戏画布 */}
      <Card
        styles={{ body: { padding: 0, display: 'flex', justifyContent: 'center' } }}
        style={{ marginBottom: 16 }}
      >
        <div style={{ position: 'relative' }}>
          <canvas
            ref={canvasRef}
            width={COLS * CELL}
            height={ROWS * CELL}
            style={{ display: 'block', borderRadius: 8 }}
          />

          {/* 游戏结束遮罩 */}
          {status === 'gameover' && (
            <div style={{
              position: 'absolute', inset: 0,
              background: 'rgba(0,0,0,0.65)', borderRadius: 8,
              display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center', gap: 16
            }}>
              <Text style={{ color: '#fff', fontSize: 28, fontWeight: 'bold' }}>
                🎮 游戏结束
              </Text>
              <Text style={{ color: '#ccc', fontSize: 16 }}>
                最终得分：{score}
              </Text>
              <Space>
                <Button type="primary" size="large" onClick={startGame}>
                  再来一局
                </Button>
              </Space>
            </div>
          )}

          {/* 暂停遮罩 */}
          {status === 'paused' && (
            <div style={{
              position: 'absolute', inset: 0,
              background: 'rgba(0,0,0,0.5)', borderRadius: 8,
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <Text style={{ color: '#fff', fontSize: 24 }}>
                ⏸️ 已暂停 — 按空格键继续
              </Text>
            </div>
          )}
        </div>
      </Card>

      {/* 操作说明 */}
      <Card size="small" style={{ maxWidth: COLS * CELL }}>
        <Text type="secondary" style={{ fontSize: 13 }}>
          🎮 操作：方向键 ↑↓←→ 或 WASD 控制方向 &nbsp;|&nbsp;
          得分越多速度越快 &nbsp;|&nbsp;
          空格键暂停 / 继续
        </Text>
      </Card>
    </div>
  )
}
