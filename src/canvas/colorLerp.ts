/**
 * RGB 颜色线性插值与缓动工具
 * 用于四季与昼夜切换时的天空、远山、树干及光影丝滑过渡
 */

interface RgbColor {
  r: number
  g: number
  b: number
}

const hexCache = new Map<string, RgbColor>()

/**
 * 将 #RRGGBB 解析为 RGB 数值对象（带缓存，避免动画循环中重复解析）
 */
export function parseHex(hex: string): RgbColor {
  const cached = hexCache.get(hex)
  if (cached) return cached

  const clean = hex.replace('#', '')
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean
  const num = Number.parseInt(full, 16)
  const rgb: RgbColor = {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  }
  hexCache.set(hex, rgb)
  return rgb
}

/**
 * 将 RGB 格式化为 rgb(...) 字符串
 */
export function rgbToCss(c: RgbColor, alpha?: number): string {
  const r = Math.round(c.r)
  const g = Math.round(c.g)
  const b = Math.round(c.b)
  return alpha === undefined ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${alpha})`
}

/**
 * 将当前 RGB 状态向目标十六进制颜色平滑逼近
 */
export function stepRgbTowards(current: RgbColor, targetHex: string, factor: number): void {
  const target = parseHex(targetHex)
  current.r += (target.r - current.r) * factor
  current.g += (target.g - current.g) * factor
  current.b += (target.b - current.b) * factor
}

/**
 * 在两色之间按比例插值并返回 CSS 颜色串
 */
export function lerpHex(hexA: string, hexB: string, t: number): string {
  const a = parseHex(hexA)
  const b = parseHex(hexB)
  const clamped = Math.max(0, Math.min(1, t))
  return rgbToCss({
    r: a.r + (b.r - a.r) * clamped,
    g: a.g + (b.g - a.g) * clamped,
    b: a.b + (b.b - a.b) * clamped,
  })
}

/**
 * 按四角权重混合四种颜色（返回独立 RGB 对象，避免污染缓存）
 */
export function blendFourRgb(
  colors: [string, string, string, string],
  weights: [number, number, number, number],
): RgbColor {
  let r = 0
  let g = 0
  let b = 0
  for (let i = 0; i < 4; i++) {
    const w = weights[i]
    if (w <= 0.001) continue
    const c = parseHex(colors[i])
    r += c.r * w
    g += c.g * w
    b += c.b * w
  }
  return { r, g, b }
}

/**
 * 克隆一份独立 RGB 对象用于动画渐变状态
 */
export function cloneHexRgb(hex: string): RgbColor {
  const c = parseHex(hex)
  return { r: c.r, g: c.g, b: c.b }
}

/**
 * 在两套四季颜色表间按季节权重与昼夜权重双重插值
 */
export function blendSeasonDayNight(
  dayColors: [string, string, string, string],
  nightColors: [string, string, string, string],
  weights: [number, number, number, number],
  nightWeight: number,
): string {
  const d = blendFourRgb(dayColors, weights)
  const n = blendFourRgb(nightColors, weights)
  return rgbToCss({
    r: d.r + (n.r - d.r) * nightWeight,
    g: d.g + (n.g - d.g) * nightWeight,
    b: d.b + (n.b - d.b) * nightWeight,
  })
}
