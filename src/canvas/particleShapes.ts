/**
 * Canvas 2D 季节自然元素绘制辅助函数库
 * 单一职责：仅负责花瓣、枫叶、银杏、雪花、萤火虫、雨滴与水波纹的矢量绘制
 */

/**
 * 绘制樱花花瓣（带微弯弧度与缺口）
 */
export function drawPetal(
  ctx: CanvasRenderingContext2D,
  size: number,
  color: string,
  alpha: number,
  tilt: number,
) {
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.scale(1, Math.max(0.35, Math.abs(Math.cos(tilt))))
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(0, -size)
  ctx.bezierCurveTo(size * 0.85, -size * 0.7, size * 0.9, size * 0.65, 0, size)
  ctx.bezierCurveTo(-size * 0.9, size * 0.65, -size * 0.85, -size * 0.7, 0, -size)
  ctx.fill()
  ctx.restore()
}

/**
 * 绘制银杏扇形叶
 */
export function drawGinkgoLeaf(
  ctx: CanvasRenderingContext2D,
  size: number,
  color: string,
  alpha: number,
  tilt: number,
) {
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.scale(1, Math.max(0.35, Math.abs(Math.cos(tilt))))
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(0, size * 0.9)
  ctx.lineTo(-size * 0.95, -size * 0.35)
  ctx.quadraticCurveTo(-size * 0.35, -size * 0.95, -size * 0.08, -size * 0.55)
  ctx.lineTo(0, -size * 0.28)
  ctx.lineTo(size * 0.08, -size * 0.55)
  ctx.quadraticCurveTo(size * 0.35, -size * 0.95, size * 0.95, -size * 0.35)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

/**
 * 绘制简化五角枫叶
 */
export function drawMapleLeaf(
  ctx: CanvasRenderingContext2D,
  size: number,
  color: string,
  alpha: number,
  tilt: number,
) {
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.scale(1, Math.max(0.4, Math.abs(Math.cos(tilt))))
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(0, -size)
  ctx.lineTo(size * 0.22, -size * 0.35)
  ctx.lineTo(size * 0.92, -size * 0.45)
  ctx.lineTo(size * 0.42, 0.05 * size)
  ctx.lineTo(size * 0.72, size * 0.58)
  ctx.lineTo(0, size * 0.32)
  ctx.lineTo(-size * 0.72, size * 0.58)
  ctx.lineTo(-size * 0.42, 0.05 * size)
  ctx.lineTo(-size * 0.92, -size * 0.45)
  ctx.lineTo(-size * 0.22, -size * 0.35)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

/**
 * 绘制雪花（前景柔和雪团 / 中景六角冰晶）
 */
export function drawSnowflake(
  ctx: CanvasRenderingContext2D,
  size: number,
  color: string,
  alpha: number,
  isCrystal: boolean,
) {
  ctx.save()
  ctx.globalAlpha = alpha
  if (!isCrystal || size < 4.2) {
    // 柔光圆雪点
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, size)
    grad.addColorStop(0, color)
    grad.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(0, 0, size, 0, Math.PI * 2)
    ctx.fill()
  } else {
    // 六角雪花结晶
    ctx.strokeStyle = color
    ctx.lineWidth = Math.max(1, size * 0.14)
    ctx.lineCap = 'round'
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3)
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(0, -size)
      ctx.moveTo(0, -size * 0.55)
      ctx.lineTo(size * 0.28, -size * 0.78)
      ctx.moveTo(0, -size * 0.55)
      ctx.lineTo(-size * 0.28, -size * 0.78)
      ctx.stroke()
    }
  }
  ctx.restore()
}

/**
 * 绘制萤火虫光晕
 */
export function drawFirefly(
  ctx: CanvasRenderingContext2D,
  size: number,
  color: string,
  glowAlpha: number,
) {
  ctx.save()
  const radius = size * 4.2
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, radius)
  grad.addColorStop(0, `rgba(244, 255, 190, ${Math.min(1, glowAlpha * 1.1)})`)
  grad.addColorStop(0.35, `${color}${Math.round(glowAlpha * 180).toString(16).padStart(2, '0')}`)
  grad.addColorStop(1, 'rgba(201, 242, 123, 0)')
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.arc(0, 0, radius, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

/**
 * 绘制夏雨雨丝
 */
export function drawRainStreak(
  ctx: CanvasRenderingContext2D,
  length: number,
  color: string,
  alpha: number,
) {
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.strokeStyle = color
  ctx.lineWidth = 1.2
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(-length * 0.18, length)
  ctx.stroke()
  ctx.restore()
}
