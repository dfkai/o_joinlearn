'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { calculateCircularity, Point, CircleResult } from '@/utils/circleCalculator'

// 关卡配置 - 引导逐渐淡出 + 分数线逐渐提高
const LEVELS = [
  {
    level: 1,
    name: '初心',
    targetScore: 50,
    guideStyle: 'solid' as const,    // 实线
    guideOpacity: 0.6,
    showStartPoint: true,
    quote: '应无所住而生其心',
    source: '《金刚经》',
  },
  {
    level: 2,
    name: '观照',
    targetScore: 55,
    guideStyle: 'dashed' as const,   // 虚线
    guideOpacity: 0.5,
    showStartPoint: true,
    quote: '观自在菩萨，行深般若波罗蜜多时',
    source: '《心经》',
  },
  {
    level: 3,
    name: '无相',
    targetScore: 60,
    guideStyle: 'dashed' as const,
    guideOpacity: 0.35,
    showStartPoint: true,
    quote: '凡所有相，皆是虚妄',
    source: '《金刚经》',
  },
  {
    level: 4,
    name: '空性',
    targetScore: 65,
    guideStyle: 'dashed' as const,
    guideOpacity: 0.25,
    showStartPoint: false,
    quote: '色即是空，空即是色',
    source: '《心经》',
  },
  {
    level: 5,
    name: '当下',
    targetScore: 70,
    guideStyle: 'dashed' as const,
    guideOpacity: 0.15,
    showStartPoint: false,
    quote: '过去心不可得，现在心不可得，未来心不可得',
    source: '《金刚经》',
  },
  {
    level: 6,
    name: '无我',
    targetScore: 75,
    guideStyle: 'dashed' as const,
    guideOpacity: 0.08,
    showStartPoint: false,
    quote: '无我相，无人相，无众生相',
    source: '《金刚经》',
  },
  {
    level: 7,
    name: '寂静',
    targetScore: 80,
    guideStyle: 'dashed' as const,
    guideOpacity: 0.04,
    showStartPoint: false,
    quote: '不生不灭，不垢不净，不增不减',
    source: '《心经》',
  },
  {
    level: 8,
    name: '本来',
    targetScore: 85,
    guideStyle: 'none' as const,
    guideOpacity: 0,
    showStartPoint: false,
    quote: '本来无一物，何处惹尘埃',
    source: '六祖慧能',
  },
  {
    level: 9,
    name: '圆觉',
    targetScore: 88,
    guideStyle: 'none' as const,
    guideOpacity: 0,
    showStartPoint: false,
    quote: '圆满十方，圆照法界',
    source: '《圆觉经》',
  },
  {
    level: 10,
    name: '圆满',
    targetScore: 92,
    guideStyle: 'none' as const,
    guideOpacity: 0,
    showStartPoint: false,
    quote: '一切有为法，如梦幻泡影',
    source: '《金刚经》',
  },
]

type GameState = 'intro' | 'transition' | 'playing' | 'drawing' | 'result' | 'complete'

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sandTextureRef = useRef<ImageData | null>(null)
  const [gameState, setGameState] = useState<GameState>('intro')
  const [currentLevel, setCurrentLevel] = useState(0)
  const [score, setScore] = useState<number>(0)
  const [liveScore, setLiveScore] = useState<number>(0)
  const [points, setPoints] = useState<Point[]>([])
  const [isDrawing, setIsDrawing] = useState(false)
  const [canvasSize, setCanvasSize] = useState({ width: 320, height: 320 })
  const [showComparison, setShowComparison] = useState(false)
  const [isDark, setIsDark] = useState(true)
  const [sandOpacity, setSandOpacity] = useState(1) // 沙盘消散动画

  // 检测系统主题
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    setIsDark(mediaQuery.matches)

    const handler = (e: MediaQueryListEvent) => setIsDark(e.matches)
    mediaQuery.addEventListener('change', handler)
    return () => mediaQuery.removeEventListener('change', handler)
  }, [])

  // 沙盘颜色（温暖的沙色）
  const sandColors = useMemo(() => ({
    base: isDark ? '#1a1714' : '#e8e0d5',
    // 划痕边缘（微微隆起的沙）
    ridge: isDark ? '#2a2622' : '#cdc4b5',
    // 划痕凹槽（深处）
    groove: isDark ? '#080706' : '#f8f5f0',
    guide: (opacity: number) => isDark
      ? `rgba(160, 140, 120, ${opacity})`
      : `rgba(90, 80, 70, ${opacity})`,
  }), [isDark])

  // 生成沙子纹理
  const generateSandTexture = useCallback((width: number, height: number) => {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return null

    // 填充基色
    ctx.fillStyle = sandColors.base
    ctx.fillRect(0, 0, width, height)

    // 添加随机噪点模拟沙粒
    const imageData = ctx.getImageData(0, 0, width, height)
    const data = imageData.data

    for (let i = 0; i < data.length; i += 4) {
      const noise = (Math.random() - 0.5) * (isDark ? 15 : 20)
      data[i] = Math.max(0, Math.min(255, data[i] + noise))
      data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + noise))
      data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + noise))
    }

    return imageData
  }, [sandColors.base, isDark])

  // 根据屏幕大小调整画布
  useEffect(() => {
    const updateSize = () => {
      const maxSize = Math.min(window.innerWidth - 60, window.innerHeight - 320, 360)
      setCanvasSize({ width: maxSize, height: maxSize })
    }
    updateSize()
    window.addEventListener('resize', updateSize)
    return () => window.removeEventListener('resize', updateSize)
  }, [])

  // 实时计算分数
  useEffect(() => {
    if (isDrawing && points.length > 10) {
      const result = calculateCircularity(points)
      setLiveScore(result.score)
    }
  }, [points, isDrawing])

  // 初始化/更新沙子纹理
  useEffect(() => {
    if (canvasSize.width > 0 && canvasSize.height > 0) {
      sandTextureRef.current = generateSandTexture(canvasSize.width, canvasSize.height)
    }
  }, [canvasSize, generateSandTexture])

  // 绘制画布
  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const { width, height } = canvasSize
    const level = LEVELS[currentLevel]
    const centerX = width / 2
    const centerY = height / 2
    const guideRadius = Math.min(width, height) * 0.38

    // 绘制沙盘背景
    if (sandTextureRef.current) {
      ctx.putImageData(sandTextureRef.current, 0, 0)
    } else {
      ctx.fillStyle = sandColors.base
      ctx.fillRect(0, 0, width, height)
    }

    // 绘制引导圆（游戏中或结果对比时）
    const shouldShowGuide = (gameState === 'playing' && level.guideStyle !== 'none') ||
                           (gameState === 'result' && showComparison)

    if (shouldShowGuide) {
      ctx.beginPath()
      ctx.arc(centerX, centerY, guideRadius, 0, Math.PI * 2)

      if (gameState === 'result') {
        ctx.strokeStyle = sandColors.guide(0.4)
        ctx.lineWidth = 1
        ctx.setLineDash([4, 6])
      } else {
        ctx.strokeStyle = sandColors.guide(level.guideOpacity)
        ctx.lineWidth = level.guideStyle === 'solid' ? 2 : 1
        if (level.guideStyle === 'dashed') {
          ctx.setLineDash([6, 10])
        }
      }
      ctx.stroke()
      ctx.setLineDash([])
    }

    // 绘制用户轨迹（沙上划痕效果）
    if (points.length > 1) {
      // 绘制路径的辅助函数
      const drawPath = () => {
        ctx.moveTo(points[0].x, points[0].y)
        for (let i = 1; i < points.length - 1; i++) {
          const xc = (points[i].x + points[i + 1].x) / 2
          const yc = (points[i].y + points[i + 1].y) / 2
          ctx.quadraticCurveTo(points[i].x, points[i].y, xc, yc)
        }
        ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y)
      }

      // 1. 外层：隆起的沙脊
      ctx.beginPath()
      drawPath()
      ctx.strokeStyle = sandColors.ridge
      ctx.lineWidth = 8
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.stroke()

      // 2. 中层：过渡
      ctx.beginPath()
      drawPath()
      ctx.strokeStyle = sandColors.base
      ctx.lineWidth = 5
      ctx.stroke()

      // 3. 内层：凹槽深处
      ctx.beginPath()
      drawPath()
      ctx.strokeStyle = sandColors.groove
      ctx.lineWidth = 2
      ctx.stroke()
    }
  }, [canvasSize, currentLevel, gameState, points, showComparison, sandColors])

  useEffect(() => {
    draw()
  }, [draw])

  // 获取触摸/鼠标位置
  const getPosition = (e: React.TouchEvent | React.MouseEvent): Point => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }

    const rect = canvas.getBoundingClientRect()

    if ('touches' in e) {
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top
      }
    }
    return {
      x: (e as React.MouseEvent).clientX - rect.left,
      y: (e as React.MouseEvent).clientY - rect.top
    }
  }

  // 开始绘制
  const handleStart = (e: React.TouchEvent | React.MouseEvent) => {
    if (gameState !== 'playing') return
    e.preventDefault()

    const pos = getPosition(e)
    setIsDrawing(true)
    setPoints([pos])
    setGameState('drawing')
    setLiveScore(0)
    setShowComparison(false)
  }

  // 绘制中
  const handleMove = (e: React.TouchEvent | React.MouseEvent) => {
    if (!isDrawing || gameState !== 'drawing') return
    e.preventDefault()

    const pos = getPosition(e)
    setPoints(prev => [...prev, pos])
  }

  // 结束绘制
  const handleEnd = (e: React.TouchEvent | React.MouseEvent) => {
    if (!isDrawing) return
    e.preventDefault()

    setIsDrawing(false)

    // 计算最终分数
    const result = calculateCircularity(points)
    setScore(result.score)
    setLiveScore(result.score)
    setGameState('result')

    // 延迟显示对比效果
    setTimeout(() => {
      setShowComparison(true)
    }, 300)
  }

  // 重新开始当前关卡
  const retry = () => {
    setPoints([])
    setScore(0)
    setLiveScore(0)
    setShowComparison(false)
    setGameState('playing')
  }

  // 进入下一关
  const nextLevel = () => {
    if (currentLevel < LEVELS.length - 1) {
      setCurrentLevel(prev => prev + 1)
      setPoints([])
      setScore(0)
      setLiveScore(0)
      setShowComparison(false)
      setGameState('transition')
    } else {
      setGameState('complete')
    }
  }

  // 开始游戏
  const startGame = () => {
    setGameState('transition')
    setCurrentLevel(0)
    setPoints([])
    setScore(0)
    setLiveScore(0)
  }

  // 从过渡页进入游戏
  const enterLevel = () => {
    setGameState('playing')
  }

  // 重新开始
  const restartGame = () => {
    setCurrentLevel(0)
    setPoints([])
    setScore(0)
    setLiveScore(0)
    setShowComparison(false)
    setGameState('transition')
  }

  const level = LEVELS[currentLevel]
  const passed = score >= level.targetScore

  // 获取结果评语
  const getResultText = () => {
    if (score >= 95) return '圆满具足'
    if (score >= 90) return '如如不动'
    if (score >= 85) return '心意相通'
    if (score >= 80) return '渐入佳境'
    if (score >= 70) return '若有所悟'
    if (score >= 60) return '尚需修行'
    return '再接再厉'
  }

  return (
    <main className="game-container">
      {/* 开场页 */}
      {gameState === 'intro' && (
        <div className="intro-overlay">
          <div className="intro-content">
            <div className="intro-circle" />
            <h1 className="intro-title">圆满</h1>
            <p className="intro-text">
              以指为笔<br />
              以屏为纸<br />
              一笔画圆<br />
              观心自在
            </p>
            <p className="intro-quote">
              「圆者，周遍无缺，自性具足」
            </p>
            <button className="action-button" onClick={startGame}>
              入定
            </button>
          </div>
        </div>
      )}

      {/* 关卡过渡页 */}
      {gameState === 'transition' && (
        <div className="transition-overlay">
          <div className="transition-content">
            <p className="transition-level">第 {level.level} 境</p>
            <h2 className="transition-name">{level.name}</h2>
            <p className="transition-quote">「{level.quote}」</p>
            <p className="transition-source">—— {level.source}</p>
            <p className="target-hint">需达 {level.targetScore}% 方可通关</p>
            <button className="action-button" onClick={enterLevel}>
              开始
            </button>
            <div className="progress-dots">
              {LEVELS.map((_, i) => (
                <div
                  key={i}
                  className={`progress-dot ${
                    i < currentLevel ? 'completed' : i === currentLevel ? 'current' : ''
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 游戏主界面 */}
      {(gameState === 'playing' || gameState === 'drawing' || gameState === 'result') && (
        <>
          <header className="game-header">
            <div className="level-info">
              <span className="level-number">第 {level.level} 境 · {level.name}</span>
              <span className="level-target">目标 {level.targetScore}%</span>
            </div>
          </header>

          <div className="canvas-wrapper">
            <canvas
              ref={canvasRef}
              className="game-canvas"
              width={canvasSize.width}
              height={canvasSize.height}
              onMouseDown={handleStart}
              onMouseMove={handleMove}
              onMouseUp={handleEnd}
              onMouseLeave={handleEnd}
              onTouchStart={handleStart}
              onTouchMove={handleMove}
              onTouchEnd={handleEnd}
            />

            {/* 分数显示 */}
            <div className="score-display">
              <div className={`score-value ${gameState === 'drawing' ? 'drawing' : ''}`}>
                {gameState === 'playing' ? '' : liveScore}
                {(gameState === 'drawing' || gameState === 'result') && (
                  <span className="score-unit">%</span>
                )}
              </div>
            </div>
          </div>

          <footer className="game-footer">
            {gameState === 'playing' && (
              <p className="hint-text">一笔画圆</p>
            )}
            {gameState === 'drawing' && (
              <p className="hint-text">心随手动...</p>
            )}
            {gameState === 'result' && (
              <>
                <p className="hint-text">{getResultText()}</p>
                {showComparison && (
                  <p className="comparison-hint">虚线为完美圆</p>
                )}
                <div className="button-group">
                  <button className="secondary-button" onClick={retry}>
                    再画
                  </button>
                  {passed && (
                    <button className="action-button" onClick={nextLevel}>
                      {currentLevel < LEVELS.length - 1 ? '下一境' : '圆满'}
                    </button>
                  )}
                </div>
              </>
            )}
          </footer>
        </>
      )}

      {/* 完成页 */}
      {gameState === 'complete' && (
        <div className="complete-overlay">
          <div className="complete-content">
            <div className="complete-circle" />
            <h1 className="complete-title">圆满</h1>
            <p className="complete-text">
              十境已过<br />
              圆融无碍<br />
              本来无缺<br />
              如是如是
            </p>
            <p className="complete-quote">
              「何期自性，本自清净；<br />
              何期自性，本不生灭；<br />
              何期自性，本自具足。」<br />
              —— 六祖慧能
            </p>
            <button className="action-button" onClick={restartGame}>
              再入
            </button>
          </div>
        </div>
      )}
    </main>
  )
}
