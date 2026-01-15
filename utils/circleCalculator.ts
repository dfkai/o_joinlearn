export interface Point {
  x: number
  y: number
}

export interface CircleResult {
  score: number
  center: Point
  radius: number
  isClosed: boolean
}

/**
 * 计算一组点形成的圆的圆度分数
 */
export function calculateCircularity(points: Point[]): CircleResult {
  if (points.length < 10) {
    return { score: 0, center: { x: 0, y: 0 }, radius: 0, isClosed: false }
  }

  // 采样点以提高计算效率
  const sampledPoints = samplePoints(points, 100)

  // 计算几何中心
  const center = calculateCenter(sampledPoints)

  // 计算每个点到中心的距离
  const distances = sampledPoints.map(p =>
    Math.sqrt(Math.pow(p.x - center.x, 2) + Math.pow(p.y - center.y, 2))
  )

  // 计算平均半径
  const avgRadius = distances.reduce((a, b) => a + b, 0) / distances.length

  // 如果半径太小，认为不是有效的圆
  if (avgRadius < 20) {
    return { score: 0, center, radius: avgRadius, isClosed: false }
  }

  // 计算标准差
  const variance = distances.reduce((sum, d) => sum + Math.pow(d - avgRadius, 2), 0) / distances.length
  const stdDev = Math.sqrt(variance)

  // 检查是否闭合（起点和终点距离）
  const startPoint = points[0]
  const endPoint = points[points.length - 1]
  const closingDistance = Math.sqrt(
    Math.pow(startPoint.x - endPoint.x, 2) + Math.pow(startPoint.y - endPoint.y, 2)
  )
  const isClosed = closingDistance < avgRadius * 0.5

  // 计算圆度分数
  // 变异系数（CV）= 标准差 / 平均值
  const cv = stdDev / avgRadius

  // 将CV转换为分数（CV越小，分数越高）
  // CV = 0 时为完美圆（100%）
  // CV = 0.3 时约为 70%
  let circularityScore = Math.max(0, 100 - cv * 200)

  // 如果没有闭合，扣分
  if (!isClosed) {
    const closingPenalty = Math.min(20, (closingDistance / avgRadius) * 30)
    circularityScore = Math.max(0, circularityScore - closingPenalty)
  }

  // 检查是否覆盖了足够的角度（应该画满一圈）
  const anglesCovered = calculateAnglesCovered(sampledPoints, center)
  if (anglesCovered < 300) {
    const anglePenalty = (360 - anglesCovered) / 360 * 30
    circularityScore = Math.max(0, circularityScore - anglePenalty)
  }

  // 平滑度检查 - 检查点之间的变化是否平滑
  const smoothnessScore = calculateSmoothness(sampledPoints, center, avgRadius)
  circularityScore = circularityScore * 0.7 + smoothnessScore * 0.3

  return {
    score: Math.round(Math.min(100, Math.max(0, circularityScore))),
    center,
    radius: avgRadius,
    isClosed
  }
}

/**
 * 采样点
 */
function samplePoints(points: Point[], targetCount: number): Point[] {
  if (points.length <= targetCount) return points

  const step = points.length / targetCount
  const sampled: Point[] = []
  for (let i = 0; i < targetCount; i++) {
    sampled.push(points[Math.floor(i * step)])
  }
  return sampled
}

/**
 * 计算几何中心
 */
function calculateCenter(points: Point[]): Point {
  const sum = points.reduce(
    (acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }),
    { x: 0, y: 0 }
  )
  return {
    x: sum.x / points.length,
    y: sum.y / points.length
  }
}

/**
 * 计算覆盖的角度范围
 */
function calculateAnglesCovered(points: Point[], center: Point): number {
  const angles = points.map(p => {
    let angle = Math.atan2(p.y - center.y, p.x - center.x) * 180 / Math.PI
    if (angle < 0) angle += 360
    return angle
  })

  // 将角度分成36个桶（每个10度）
  const buckets = new Array(36).fill(false)
  angles.forEach(angle => {
    const bucketIndex = Math.floor(angle / 10) % 36
    buckets[bucketIndex] = true
  })

  // 计算覆盖的角度
  return buckets.filter(b => b).length * 10
}

/**
 * 计算平滑度分数
 */
function calculateSmoothness(points: Point[], center: Point, avgRadius: number): number {
  if (points.length < 3) return 0

  // 计算相邻点距离中心的变化率
  const distanceChanges: number[] = []
  for (let i = 1; i < points.length; i++) {
    const prevDist = Math.sqrt(
      Math.pow(points[i-1].x - center.x, 2) + Math.pow(points[i-1].y - center.y, 2)
    )
    const currDist = Math.sqrt(
      Math.pow(points[i].x - center.x, 2) + Math.pow(points[i].y - center.y, 2)
    )
    distanceChanges.push(Math.abs(currDist - prevDist))
  }

  // 平均变化率
  const avgChange = distanceChanges.reduce((a, b) => a + b, 0) / distanceChanges.length

  // 变化率越小越平滑
  const smoothnessRatio = avgChange / avgRadius
  return Math.max(0, 100 - smoothnessRatio * 500)
}

/**
 * 获取评级文字
 */
export function getScoreRating(score: number): {
  rating: string
  emoji: string
  message: string
} {
  if (score >= 95) {
    return { rating: 'perfect', emoji: '🎯', message: '完美！你是圆的大师！' }
  } else if (score >= 85) {
    return { rating: 'great', emoji: '🌟', message: '太棒了！几乎完美的圆！' }
  } else if (score >= 70) {
    return { rating: 'good', emoji: '👍', message: '不错！继续努力！' }
  } else if (score >= 50) {
    return { rating: 'ok', emoji: '😊', message: '还可以，再来一次！' }
  } else {
    return { rating: 'try-again', emoji: '💪', message: '别灰心，多练习！' }
  }
}
