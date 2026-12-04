import type { SeasonId } from '../types/season'

/**
 * 树冠末梢节点（供粒子抖落与冬夜灯笼锚定使用）
 */
export interface CanopyNode {
  x: number
  y: number
  radius: number
  swayWeight: number
  seed: number
}

/**
 * 外围实时飘动叶片（在离屏手绘树冠之上增加微风颤动与“今日之叶”）
 */
interface LiveRimLeaf {
  x: number
  y: number
  angle: number
  size: number
  phase: number
  hueSeed: number
  dayIndex: number
}

/**
 * 树下山坡草浪、野花、菌菇与落叶点位
 */
export interface RootFlora {
  offsetX: number
  offsetY: number
  height: number
  curve: number
  seed: number
}

interface BranchCurve {
  pts: Array<{ x: number; y: number; thick: number }>
  depth: number
  hasSubTwigs?: boolean
}

interface FoliageCluster {
  x: number
  y: number
  rx: number
  ry: number
  tier: 0 | 1 | 2 | 3 // 0=深阴影底，1=中暗，2=主体亮，3=向阳高光
  seed: number
}

export interface TreeGeometry {
  rootX: number
  rootY: number
  scale: number
  dpr: number
  /** 离屏缓存矩形在本地坐标系中的偏移与宽高 */
  boxLeft: number
  boxTop: number
  boxW: number
  boxH: number
  canopy: CanopyNode[]
  rimLeaves: LiveRimLeaf[]
  flora: RootFlora[]
  lanternAnchor: CanopyNode
  /** 预先精细绘制的四套季节离屏画布（白天与夜间） */
  sprites: {
    barkDay: HTMLCanvasElement
    barkNight: HTMLCanvasElement
    springDay: HTMLCanvasElement
    springNight: HTMLCanvasElement
    summerDay: HTMLCanvasElement
    summerNight: HTMLCanvasElement
    autumnDay: HTMLCanvasElement
    autumnNight: HTMLCanvasElement
    winterSnowDay: HTMLCanvasElement
    winterSnowNight: HTMLCanvasElement
  }
}

function createSeededRandom(seed: number) {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

/**
 * 计算山坡曲线对应 X 坐标的 Y 高度（与 SeasonCanvas 远山弧线对齐）
 */
export function getHillYAtX(x: number, width: number, height: number): number {
  const t = Math.max(0, Math.min(1, x / Math.max(1, width)))
  if (t <= 0.48) {
    const u = t / 0.48
    const p0 = height * 0.78
    const p1 = height * 0.69
    const p2 = height * 0.76
    return (1 - u) * (1 - u) * p0 + 2 * (1 - u) * u * p1 + u * u * p2
  }
  const u = (t - 0.48) / 0.52
  const p0 = height * 0.76
  const p1 = height * 0.83
  const p2 = height * 0.72
  return (1 - u) * (1 - u) * p0 + 2 * (1 - u) * u * p1 + u * u * p2
}

export function applyWindOffset(
  localX: number,
  localY: number,
  swayWeight: number,
  windOffset: number,
): { x: number; y: number } {
  const dx = windOffset * swayWeight
  const dy = Math.abs(dx) * 0.12
  return { x: localX + dx, y: localY + dy }
}

/**
 * 构建手绘吉卜力 / Sorairo 风格的东方岁时古树
 * 采用艺术化不对称主干与盘根 + 离屏多层精细叶簇预渲染，兼顾真实植物质感与 60fps
 */
export function buildTreeGeometry(width: number, height: number): TreeGeometry {
  const isMobile = width < 768
  const rootX = isMobile ? width * 0.66 : width * 0.73
  const rootY = getHillYAtX(rootX, width, height) + (isMobile ? 16 : 22)
  const baseDim = Math.min(width * (isMobile ? 0.88 : 0.68), height)
  const scale = Math.max(0.55, Math.min(1.22, baseDim / 730))
  const dpr = Math.min(window.devicePixelRatio || 1, 2)

  const rand = createSeededRandom(20261209)

  // 定义自然苍劲的 S 型弯曲主干与非对称主枝骨架（本地坐标，以树根为 0,0）
  const s = scale
  const boughs: BranchCurve[] = [
    // 1. 盘曲厚实主干
    {
      depth: 0,
      pts: [
        { x: 0, y: 8 * s, thick: 32 * s },
        { x: -12 * s, y: -38 * s, thick: 21 * s },
        { x: -4 * s, y: -88 * s, thick: 16 * s },
        { x: 6 * s, y: -132 * s, thick: 11 * s },
      ],
    },
    // 2. 左侧低位舒展大枝（兼作冬夜挂灯笼的挑枝）
    {
      depth: 1,
      pts: [
        { x: -7 * s, y: -84 * s, thick: 12 * s },
        { x: -48 * s, y: -102 * s, thick: 8.5 * s },
        { x: -92 * s, y: -116 * s, thick: 5 * s },
        { x: -126 * s, y: -112 * s, thick: 2.2 * s },
      ],
    },
    // 3. 左上主冠枝
    {
      depth: 1,
      pts: [
        { x: 0, y: -112 * s, thick: 10.5 * s },
        { x: -34 * s, y: -152 * s, thick: 7.5 * s },
        { x: -72 * s, y: -188 * s, thick: 4.5 * s },
        { x: -102 * s, y: -204 * s, thick: 2 * s },
      ],
    },
    // 4. 顶冠主枝（微偏左后右扬）
    {
      depth: 1,
      pts: [
        { x: 5 * s, y: -128 * s, thick: 10 * s },
        { x: -6 * s, y: -178 * s, thick: 7 * s },
        { x: 16 * s, y: -222 * s, thick: 4.2 * s },
        { x: 8 * s, y: -252 * s, thick: 1.8 * s },
      ],
    },
    // 5. 右上舒展主枝
    {
      depth: 1,
      pts: [
        { x: 4 * s, y: -116 * s, thick: 10.5 * s },
        { x: 46 * s, y: -148 * s, thick: 7.5 * s },
        { x: 86 * s, y: -174 * s, thick: 4.5 * s },
        { x: 116 * s, y: -192 * s, thick: 2 * s },
      ],
    },
    // 6. 右侧低位平展横枝
    {
      depth: 1,
      pts: [
        { x: -2 * s, y: -92 * s, thick: 11 * s },
        { x: 42 * s, y: -104 * s, thick: 7.8 * s },
        { x: 88 * s, y: -114 * s, thick: 4.6 * s },
        { x: 122 * s, y: -106 * s, thick: 2 * s },
      ],
    },
  ]

  // 从主枝滋生出丰富的自然细枝，形成错落树冠骨架
  const secondaryBranches: BranchCurve[] = []
  for (let i = 1; i < boughs.length; i++) {
    const parent = boughs[i]
    for (let k = 1; k < parent.pts.length; k++) {
      const p = parent.pts[k]
      const prev = parent.pts[k - 1]
      const baseAngle = Math.atan2(p.y - prev.y, p.x - prev.x)
      const branchCount = k === parent.pts.length - 1 ? 3 : 2

      for (let b = 0; b < branchCount; b++) {
        const side = b === 0 ? -1 : b === 1 ? 1 : rand() > 0.5 ? -1 : 1
        const subAngle = baseAngle + side * (0.42 + rand() * 0.45) - 0.14
        const subLen = (24 + rand() * 26) * s
        const mx = p.x + Math.cos(subAngle + (rand() - 0.5) * 0.22) * subLen * 0.52
        const my = p.y + Math.sin(subAngle + (rand() - 0.5) * 0.22) * subLen * 0.52
        const ex = p.x + Math.cos(subAngle) * subLen
        const ey = p.y + Math.sin(subAngle) * subLen
        secondaryBranches.push({
          depth: 2,
          pts: [
            { x: p.x, y: p.y, thick: Math.max(1.8, p.thick * 0.72) },
            { x: mx, y: my, thick: Math.max(1.3, p.thick * 0.46) },
            { x: ex, y: ey, thick: Math.max(0.9, 1.2 * s) },
          ],
        })

        // 细末梢小丫
        if (rand() > 0.25) {
          const twigAngle = subAngle + (rand() - 0.5) * 0.85
          const twigLen = (14 + rand() * 14) * s
          secondaryBranches.push({
            depth: 3,
            pts: [
              { x: mx, y: my, thick: Math.max(1.1, p.thick * 0.34) },
              {
                x: mx + Math.cos(twigAngle) * twigLen,
                y: my + Math.sin(twigAngle) * twigLen,
                thick: 0.8 * s,
              },
            ],
          })
        }
      }
    }
  }

  const allBranches = [...boughs, ...secondaryBranches]

  // 定义 6 团饱满且有透气天窗（木漏れ日）的自然树冠云团锚点
  const crownCenters = [
    { x: -102 * s, y: -124 * s, r: 44 * s },
    { x: -72 * s, y: -182 * s, r: 52 * s },
    { x: -10 * s, y: -222 * s, r: 58 * s },
    { x: 54 * s, y: -196 * s, r: 50 * s },
    { x: 96 * s, y: -128 * s, r: 46 * s },
    { x: 4 * s, y: -158 * s, r: 48 * s },
  ]

  // 在云团锚点周围生成海量小叶簇位置，按高度划分阴影/向阳层次
  const clusters: FoliageCluster[] = []
  const canopy: CanopyNode[] = []

  for (const c of crownCenters) {
    canopy.push({
      x: c.x,
      y: c.y,
      radius: c.r,
      swayWeight: Math.min(1, Math.abs(c.y) / (240 * s)),
      seed: rand(),
    })

    const count = 42
    for (let i = 0; i < count; i++) {
      const ang = rand() * Math.PI * 2
      const dist = Math.sqrt(rand()) * c.r * 1.15
      const fx = c.x + Math.cos(ang) * dist
      const fy = c.y + Math.sin(ang) * dist * 0.74
      // 越靠下方/内侧越偏向阴影层(0/1)，越靠上方/右上受光越偏向高光层(2/3)
      const lightBias = (-fy / (260 * s)) * 0.65 + (fx / (240 * s)) * 0.2 + rand() * 0.48
      const tier: 0 | 1 | 2 | 3 =
        lightBias < 0.34 ? 0 : lightBias < 0.58 ? 1 : lightBias < 0.8 ? 2 : 3

      clusters.push({
        x: fx,
        y: fy,
        rx: (10 + rand() * 14) * s,
        ry: (7 + rand() * 10) * s,
        tier,
        seed: rand(),
      })
    }
  }

  // 外围实时飘动叶片（在静态高精细树冠外缘增添动态呼吸感）
  const rimLeaves: LiveRimLeaf[] = Array.from({ length: 48 }, (_, idx) => {
    const c = crownCenters[idx % crownCenters.length]
    const ang = rand() * Math.PI * 2
    const dist = c.r * (0.78 + rand() * 0.42)
    return {
      x: c.x + Math.cos(ang) * dist,
      y: c.y + Math.sin(ang) * dist * 0.76,
      angle: ang + (rand() - 0.5) * 0.6,
      size: (5.5 + rand() * 4.5) * s,
      phase: rand() * Math.PI * 2,
      hueSeed: rand(),
      dayIndex: Math.floor((idx / 48) * 365) + 1,
    }
  })

  // 离屏精灵画布边界盒
  const boxLeft = -195 * s
  const boxTop = -310 * s
  const boxW = Math.ceil(390 * s)
  const boxH = Math.ceil(345 * s)

  const lanternAnchor: CanopyNode = {
    x: -116 * s,
    y: -113 * s,
    radius: 10 * s,
    swayWeight: 0.48,
    seed: 0.5,
  }

  // 树下贴合树根阴影与山坡起伏的草丛点位
  const baseHillY = getHillYAtX(rootX, width, height)
  const flora: RootFlora[] = Array.from({ length: 38 }, (_, idx) => {
    const spreadX = (idx - 18.5) * 4.4 * s + (rand() - 0.5) * 4.5
    const slopeY = getHillYAtX(rootX + spreadX, width, height) - baseHillY + (3 + rand() * 5) * s
    return {
      offsetX: spreadX,
      offsetY: slopeY,
      height: (9 + rand() * 14) * s * (1 - Math.min(0.45, Math.abs(spreadX) / (130 * s))),
      curve: (rand() - 0.5) * 12 * s,
      seed: rand(),
    }
  })

  // 预渲染白天与夜间各季节的高精细离屏精灵
  const makeSprite = (paintFn: (ctx: CanvasRenderingContext2D) => void) => {
    const c = document.createElement('canvas')
    c.width = Math.max(1, Math.floor(boxW * dpr))
    c.height = Math.max(1, Math.floor(boxH * dpr))
    const sctx = c.getContext('2d')
    if (sctx) {
      sctx.setTransform(dpr, 0, 0, dpr, -boxLeft * dpr, -boxTop * dpr)
      paintFn(sctx)
    }
    return c
  }

  const sprites = {
    barkDay: makeSprite((c) => paintBarkLayer(c, allBranches, s, false)),
    barkNight: makeSprite((c) => paintBarkLayer(c, allBranches, s, true)),
    springDay: makeSprite((c) => paintCanopySprite(c, clusters, s, 'spring', false)),
    springNight: makeSprite((c) => paintCanopySprite(c, clusters, s, 'spring', true)),
    summerDay: makeSprite((c) => paintCanopySprite(c, clusters, s, 'summer', false)),
    summerNight: makeSprite((c) => paintCanopySprite(c, clusters, s, 'summer', true)),
    autumnDay: makeSprite((c) => paintCanopySprite(c, clusters, s, 'autumn', false)),
    autumnNight: makeSprite((c) => paintCanopySprite(c, clusters, s, 'autumn', true)),
    winterSnowDay: makeSprite((c) => paintWinterSnowLayer(c, allBranches, s, false)),
    winterSnowNight: makeSprite((c) => paintWinterSnowLayer(c, allBranches, s, true)),
  }

  return {
    rootX,
    rootY,
    scale,
    dpr,
    boxLeft,
    boxTop,
    boxW,
    boxH,
    canopy,
    rimLeaves,
    flora,
    lanternAnchor,
    sprites,
  }
}

/**
 * 对骨架控制点列做二次平滑插值采样，消除折线拐角
 */
function sampleSmoothBranch(pts: Array<{ x: number; y: number; thick: number }>) {
  if (pts.length <= 2) return pts
  const out: Array<{ x: number; y: number; thick: number }> = []
  const segCount = pts.length - 1
  for (let i = 0; i < segCount; i++) {
    const p0 = pts[Math.max(0, i - 1)]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[Math.min(pts.length - 1, i + 2)]
    const subSteps = 8
    for (let st = 0; st < subSteps; st++) {
      const t = st / subSteps
      const t2 = t * t
      const t3 = t2 * t
      // Catmull-Rom 样条，穿过每个控制点并保持切线连续
      const x =
        0.5 *
        (2 * p1.x +
          (-p0.x + p2.x) * t +
          (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
          (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3)
      const y =
        0.5 *
        (2 * p1.y +
          (-p0.y + p2.y) * t +
          (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
          (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3)
      const thick = p1.thick + (p2.thick - p1.thick) * t
      out.push({ x, y, thick })
    }
  }
  out.push(pts[pts.length - 1])
  return out
}

/**
 * 绘制具象树皮纹理、盘根与立体受光枝干
 */
function paintBarkLayer(
  ctx: CanvasRenderingContext2D,
  branches: BranchCurve[],
  scale: number,
  isNight: boolean,
) {
  const baseColor = isNight ? '#1E1C24' : '#43332A'
  const shadowColor = isNight ? '#131118' : '#2C201A'
  const highlightColor = isNight ? 'rgba(165, 192, 224, 0.16)' : 'rgba(222, 188, 152, 0.28)'
  const rand = createSeededRandom(7788)

  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  // 1. 盘根喇叭口抓地底座
  ctx.fillStyle = baseColor
  ctx.beginPath()
  ctx.moveTo(-36 * scale, 10 * scale)
  ctx.bezierCurveTo(-18 * scale, 4 * scale, -14 * scale, -10 * scale, -12 * scale, -34 * scale)
  ctx.lineTo(10 * scale, -34 * scale)
  ctx.bezierCurveTo(13 * scale, -8 * scale, 20 * scale, 5 * scale, 38 * scale, 10 * scale)
  ctx.quadraticCurveTo(8 * scale, 14 * scale, -36 * scale, 10 * scale)
  ctx.closePath()
  ctx.fill()

  // 2. 逐段绘制平滑 Catmull-Rom 锥度曲线枝干
  for (const br of branches) {
    const pts = br.pts
    if (pts.length < 2) continue
    const samples = sampleSmoothBranch(pts)

    const left: Array<{ x: number; y: number }> = []
    const right: Array<{ x: number; y: number }> = []
    for (let i = 0; i < samples.length; i++) {
      const curr = samples[i]
      const prev = samples[Math.max(0, i - 1)]
      const next = samples[Math.min(samples.length - 1, i + 1)]
      const dx = next.x - prev.x
      const dy = next.y - prev.y
      const len = Math.hypot(dx, dy) || 1
      const nx = -dy / len
      const ny = dx / len
      const hw = curr.thick * 0.5
      left.push({ x: curr.x + nx * hw, y: curr.y + ny * hw })
      right.push({ x: curr.x - nx * hw, y: curr.y - ny * hw })
    }

    ctx.fillStyle = baseColor
    ctx.beginPath()
    ctx.moveTo(left[0].x, left[0].y)
    for (let i = 1; i < left.length; i++) {
      ctx.lineTo(left[i].x, left[i].y)
    }
    for (let i = right.length - 1; i >= 0; i--) {
      ctx.lineTo(right[i].x, right[i].y)
    }
    ctx.closePath()
    ctx.fill()

    // 末端关节圆角，消除连接痕迹
    const last = samples[samples.length - 1]
    ctx.beginPath()
    ctx.arc(last.x, last.y, last.thick * 0.48, 0, Math.PI * 2)
    ctx.fill()

    // 主干与一级大枝绘制暗部阴影纹理与右侧受光木纹高光
    if (br.depth <= 1) {
      ctx.strokeStyle = shadowColor
      ctx.lineWidth = Math.max(1, 1.4 * scale)
      for (let g = 0; g < 6; g++) {
        const startIdx = Math.floor(rand() * (samples.length - 3))
        const span = 2 + Math.floor(rand() * 3)
        const offsetFrac = (rand() - 0.65) * 0.55
        ctx.beginPath()
        for (let j = startIdx; j <= Math.min(samples.length - 1, startIdx + span); j++) {
          const lx = left[j].x + (right[j].x - left[j].x) * (0.5 + offsetFrac)
          const ly = left[j].y + (right[j].y - left[j].y) * (0.5 + offsetFrac)
          if (j === startIdx) ctx.moveTo(lx, ly)
          else ctx.lineTo(lx, ly)
        }
        ctx.stroke()
      }

      // 受光轮廓边缘
      ctx.strokeStyle = highlightColor
      ctx.lineWidth = Math.max(1.1, 1.8 * scale)
      ctx.beginPath()
      ctx.moveTo(right[0].x, right[0].y)
      for (let i = 1; i < right.length; i++) {
        ctx.lineTo(right[i].x, right[i].y)
      }
      ctx.stroke()
    }
  }
  ctx.restore()
}

/**
 * 预渲染吉卜力 / Sorairo 风格四层立体植物树冠
 * 由上千片带方向与明暗层次的手绘小叶 / 五瓣樱花 / 枫叶杏叶堆叠而成
 */
function paintCanopySprite(
  ctx: CanvasRenderingContext2D,
  clusters: FoliageCluster[],
  scale: number,
  season: Exclude<SeasonId, 'winter'>,
  isNight: boolean,
) {
  const rand = createSeededRandom(season === 'spring' ? 101 : season === 'summer' ? 202 : 303)

  const palettes: Record<
    Exclude<SeasonId, 'winter'>,
    { day: [string, string, string, string]; night: [string, string, string, string] }
  > = {
    spring: {
      day: ['#9B566E', '#D47B96', '#F4B4C6', '#FFF0F5'],
      night: ['#4D2D3D', '#7E4B60', '#B37188', '#DFACB9'],
    },
    summer: {
      day: ['#174234', '#27664B', '#449461', '#83CE74'],
      night: ['#0D2622', '#173E37', '#265D4E', '#41866D'],
    },
    autumn: {
      day: ['#6E2419', '#AC3B25', '#DF772B', '#F4BE49'],
      night: ['#3D1815', '#6E2A1E', '#9C4D24', '#C48335'],
    },
  }

  const tierColors = isNight ? palettes[season].night : palettes[season].day

  // 按深度层级 0 -> 3 逐层堆叠，形成真实的体块明暗过渡
  for (let tier = 0; tier <= 3; tier++) {
    for (const cl of clusters) {
      if (cl.tier !== tier) continue
      const color = tierColors[tier]
      const leafCount = tier === 0 ? 7 : tier === 3 ? 6 : 8

      for (let i = 0; i < leafCount; i++) {
        const ox = (rand() - 0.5) * cl.rx * 1.45
        const oy = (rand() - 0.5) * cl.ry * 1.35
        const angle = (rand() - 0.5) * Math.PI
        const lx = cl.x + ox
        const ly = cl.y + oy

        ctx.save()
        ctx.translate(lx, ly)
        ctx.rotate(angle)

        if (season === 'spring') {
          // 樱花树冠：以碎花团 + 少量嫩绿芽点缀
          const rad = (4.8 + rand() * 3.8) * scale
          ctx.globalAlpha = tier === 0 ? 0.88 : 0.94
          ctx.fillStyle = rand() > 0.88 && tier >= 2 ? (isNight ? '#3B6652' : '#85C78E') : color
          for (let p = 0; p < 5; p++) {
            const a = (p * Math.PI * 2) / 5
            ctx.beginPath()
            ctx.ellipse(
              Math.cos(a) * rad * 0.5,
              Math.sin(a) * rad * 0.5,
              rad * 0.45,
              rad * 0.28,
              a,
              0,
              Math.PI * 2,
            )
            ctx.fill()
          }
          if (tier >= 2) {
            ctx.fillStyle = isNight ? '#B87A42' : '#F4B964'
            ctx.beginPath()
            ctx.arc(0, 0, rad * 0.18, 0, Math.PI * 2)
            ctx.fill()
          }
        } else if (season === 'summer') {
          // 盛夏树冠：饱满尖叶丛堆叠出吉卜力油画感
          const len = (10 + rand() * 7) * scale
          const wid = (5.2 + rand() * 3.2) * scale
          ctx.globalAlpha = tier === 0 ? 0.92 : 0.94
          ctx.fillStyle = color
          ctx.beginPath()
          ctx.moveTo(-len * 0.3, 0)
          ctx.quadraticCurveTo(len * 0.3, -wid, len, 0)
          ctx.quadraticCurveTo(len * 0.3, wid, -len * 0.3, 0)
          ctx.fill()
        } else {
          // 深秋树冠：枫叶与银杏混植
          const len = (9.5 + rand() * 6.5) * scale
          ctx.globalAlpha = tier === 0 ? 0.9 : 0.95
          ctx.fillStyle = color
          ctx.beginPath()
          if (rand() > 0.45) {
            ctx.moveTo(-len * 0.2, 0)
            ctx.lineTo(len * 0.82, -len * 0.6)
            ctx.quadraticCurveTo(len * 1.02, 0, len * 0.82, len * 0.6)
            ctx.closePath()
          } else {
            ctx.moveTo(-len * 0.2, 0)
            ctx.lineTo(len * 0.36, -len * 0.58)
            ctx.lineTo(len * 0.52, -len * 0.22)
            ctx.lineTo(len, 0)
            ctx.lineTo(len * 0.52, len * 0.22)
            ctx.lineTo(len * 0.36, len * 0.58)
            ctx.closePath()
          }
          ctx.fill()
        }

        ctx.restore()
      }
    }
  }
}

/**
 * 预渲染冬日枝头天然积雪（含蓝灰阴影底面与纯白蓬松雪顶）
 */
function paintWinterSnowLayer(
  ctx: CanvasRenderingContext2D,
  branches: BranchCurve[],
  scale: number,
  isNight: boolean,
) {
  const snowShadow = isNight ? 'rgba(130, 160, 194, 0.55)' : 'rgba(176, 202, 228, 0.72)'
  const snowTop = isNight ? 'rgba(222, 236, 250, 0.88)' : 'rgba(255, 255, 255, 0.96)'

  ctx.save()
  ctx.lineCap = 'round'
  for (const br of branches) {
    if (br.depth === 0) continue
    const pts = sampleSmoothBranch(br.pts)
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i]
      const p1 = pts[i + 1]
      // 仅横向/缓斜向上的枝条上沿积雪
      if (Math.abs(p1.x - p0.x) < Math.abs(p1.y - p0.y) * 0.32) continue

      const midThick = (p0.thick + p1.thick) * 0.5
      const snowW = Math.max(1.6 * scale, midThick * 0.52)

      ctx.strokeStyle = snowShadow
      ctx.lineWidth = snowW
      ctx.beginPath()
      ctx.moveTo(p0.x, p0.y - p0.thick * 0.34)
      ctx.lineTo(p1.x, p1.y - p1.thick * 0.34)
      ctx.stroke()

      ctx.strokeStyle = snowTop
      ctx.lineWidth = snowW * 0.72
      ctx.beginPath()
      ctx.moveTo(p0.x, p0.y - p0.thick * 0.42)
      ctx.lineTo(p1.x, p1.y - p1.thick * 0.42)
      ctx.stroke()
    }
  }
  ctx.restore()
}

/**
 * 绘制手绘吉卜力 / Sorairo 岁时古树（60fps 离屏精灵合成 + 实时风弯切变 + 动态外缘落叶/灯笼/草浪）
 */
export function drawSeasonalTree(
  ctx: CanvasRenderingContext2D,
  tree: TreeGeometry,
  seasonWeights: Record<SeasonId, number>,
  nightWeight: number,
  dayOfYear: number,
  tick: number,
  windOffset: number,
  lanternAngle: number,
) {
  const { rootX, rootY, scale, boxLeft, boxTop, boxW, boxH, sprites, rimLeaves, flora, lanternAnchor } = tree
  const dayWeight = 1 - nightWeight

  // 1. 树根柔和地面投影
  ctx.save()
  const shadowGrad = ctx.createRadialGradient(rootX, rootY + 6 * scale, 4, rootX, rootY + 6 * scale, 82 * scale)
  shadowGrad.addColorStop(0, `rgba(10, 16, 14, ${0.24 + nightWeight * 0.18})`)
  shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = shadowGrad
  ctx.beginPath()
  ctx.ellipse(rootX, rootY + 7 * scale, 78 * scale, 15 * scale, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // 2. 以树根为锚点做微风弹性错切弯曲，让整个高精细画布平滑随风轻摇
  const windSkew = Math.max(-0.085, Math.min(0.085, windOffset * 0.0022))

  ctx.save()
  ctx.translate(rootX, rootY)
  ctx.transform(1, 0, -windSkew, 1, 0, 0)

  // 2a. 绘制苍劲古树干（白天/夜间平滑交叉淡入）
  if (dayWeight > 0.01) {
    ctx.globalAlpha = dayWeight
    ctx.drawImage(sprites.barkDay, boxLeft, boxTop, boxW, boxH)
  }
  if (nightWeight > 0.01) {
    ctx.globalAlpha = nightWeight
    ctx.drawImage(sprites.barkNight, boxLeft, boxTop, boxW, boxH)
  }

  // 2b. 绘制四季丰茂手绘树冠（按四季权重 & 昼夜权重交叉融合）
  const drawSeasonSprite = (daySprite: HTMLCanvasElement, nightSprite: HTMLCanvasElement, weight: number) => {
    if (weight <= 0.015) return
    if (dayWeight > 0.01) {
      ctx.globalAlpha = weight * dayWeight
      ctx.drawImage(daySprite, boxLeft, boxTop, boxW, boxH)
    }
    if (nightWeight > 0.01) {
      ctx.globalAlpha = weight * nightWeight
      ctx.drawImage(nightSprite, boxLeft, boxTop, boxW, boxH)
    }
  }

  drawSeasonSprite(sprites.springDay, sprites.springNight, seasonWeights.spring)
  drawSeasonSprite(sprites.summerDay, sprites.summerNight, seasonWeights.summer)
  drawSeasonSprite(sprites.autumnDay, sprites.autumnNight, seasonWeights.autumn)
  drawSeasonSprite(sprites.winterSnowDay, sprites.winterSnowNight, seasonWeights.winter)

  // 2c. 树冠外缘实时颤动花叶 + 代表“今日”的呼吸亮点
  const nonWinter = 1 - seasonWeights.winter
  if (nonWinter > 0.02) {
    for (const lf of rimLeaves) {
      const flutter = Math.sin(tick * 0.055 + lf.phase) * 0.18
      const isToday = Math.abs(lf.dayIndex - dayOfYear) <= 4
      ctx.save()
      ctx.translate(lf.x, lf.y)
      ctx.rotate(lf.angle + flutter)

      if (seasonWeights.spring > 0.02) {
        ctx.globalAlpha = seasonWeights.spring * 0.9
        ctx.fillStyle = nightWeight > 0.5 ? '#CFA0AE' : '#FBE0E7'
        ctx.beginPath()
        ctx.ellipse(0, 0, lf.size * 0.65, lf.size * 0.36, 0, 0, Math.PI * 2)
        ctx.fill()
      }
      if (seasonWeights.summer > 0.02) {
        ctx.globalAlpha = seasonWeights.summer * 0.92
        ctx.fillStyle = nightWeight > 0.5 ? '#35745F' : '#76C96E'
        ctx.beginPath()
        ctx.ellipse(0, 0, lf.size * 0.72, lf.size * 0.36, 0, 0, Math.PI * 2)
        ctx.fill()
      }
      if (seasonWeights.autumn > 0.02) {
        ctx.globalAlpha = seasonWeights.autumn * 0.92
        ctx.fillStyle = lf.hueSeed > 0.5 ? '#F2B84B' : '#DF5E34'
        ctx.beginPath()
        ctx.ellipse(0, 0, lf.size * 0.68, lf.size * 0.38, 0, 0, Math.PI * 2)
        ctx.fill()
      }

      if (isToday) {
        const pulse = 0.4 + 0.4 * Math.sin(tick * 0.065)
        ctx.globalAlpha = pulse * nonWinter
        ctx.fillStyle = '#FFF8DC'
        ctx.beginPath()
        ctx.arc(0, 0, lf.size * 0.42, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    }
  }

  // 2d. 冬季挑枝上悬挂随风轻晃的暖光灯笼
  if (seasonWeights.winter > 0.015) {
    drawWinterLantern(
      ctx,
      lanternAnchor.x,
      lanternAnchor.y,
      scale,
      seasonWeights.winter,
      nightWeight,
      tick,
      lanternAngle,
    )
  }

  ctx.restore()

  // 3. 树下风吹草浪与季节微生态
  drawRootEcosystem(ctx, rootX, rootY, scale, flora, seasonWeights, nightWeight, tick, windOffset)
}

function drawWinterLantern(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  scale: number,
  winterWeight: number,
  nightWeight: number,
  tick: number,
  lanternAngle: number,
) {
  const cordLen = 18 * scale
  const lanternW = 13 * scale
  const lanternH = 18 * scale
  const flicker = 0.88 + 0.12 * Math.sin(tick * 0.08)

  ctx.save()
  ctx.globalAlpha = winterWeight
  ctx.translate(ax, ay)
  ctx.rotate(lanternAngle)

  ctx.strokeStyle = nightWeight > 0.5 ? '#8BA0B8' : '#4E5C6D'
  ctx.lineWidth = Math.max(1, 1.3 * scale)
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(0, cordLen)
  ctx.stroke()

  const centerY = cordLen + lanternH * 0.5
  const glowR = (44 + nightWeight * 32) * scale * flicker
  const glow = ctx.createRadialGradient(0, centerY, 2, 0, centerY, glowR)
  glow.addColorStop(0, `rgba(248, 186, 102, ${0.46 + nightWeight * 0.3})`)
  glow.addColorStop(0.45, `rgba(242, 160, 72, ${0.14 + nightWeight * 0.12})`)
  glow.addColorStop(1, 'rgba(242, 160, 72, 0)')
  ctx.fillStyle = glow
  ctx.beginPath()
  ctx.arc(0, centerY, glowR, 0, Math.PI * 2)
  ctx.fill()

  const bodyGrad = ctx.createRadialGradient(0, centerY, 1, 0, centerY, lanternH * 0.7)
  bodyGrad.addColorStop(0, '#FFF1C9')
  bodyGrad.addColorStop(0.6, '#F4A950')
  bodyGrad.addColorStop(1, '#C9632B')
  ctx.fillStyle = bodyGrad
  ctx.beginPath()
  ctx.ellipse(0, centerY, lanternW * 0.5, lanternH * 0.5, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#2A2220'
  ctx.fillRect(-lanternW * 0.28, cordLen - 1.5, lanternW * 0.56, 3 * scale)
  ctx.fillRect(-lanternW * 0.25, cordLen + lanternH - 1.5, lanternW * 0.5, 2.8 * scale)

  ctx.strokeStyle = '#D96D3B'
  ctx.lineWidth = Math.max(1, 1.4 * scale)
  ctx.beginPath()
  ctx.moveTo(0, cordLen + lanternH + 1)
  ctx.lineTo(0, cordLen + lanternH + 8 * scale)
  ctx.stroke()

  ctx.restore()
}

function drawRootEcosystem(
  ctx: CanvasRenderingContext2D,
  rootX: number,
  rootY: number,
  scale: number,
  flora: RootFlora[],
  weights: Record<SeasonId, number>,
  nightWeight: number,
  tick: number,
  windOffset: number,
) {
  ctx.save()

  if (weights.winter > 0.02) {
    ctx.save()
    const driftGrad = ctx.createRadialGradient(
      rootX,
      rootY + 5 * scale,
      4,
      rootX,
      rootY + 5 * scale,
      64 * scale,
    )
    const driftAlpha = weights.winter * (0.72 - nightWeight * 0.22)
    driftGrad.addColorStop(0, nightWeight > 0.5 ? `rgba(216, 232, 248, ${driftAlpha})` : `rgba(255, 255, 255, ${driftAlpha})`)
    driftGrad.addColorStop(0.65, nightWeight > 0.5 ? `rgba(216, 232, 248, ${driftAlpha * 0.45})` : `rgba(255, 255, 255, ${driftAlpha * 0.45})`)
    driftGrad.addColorStop(1, 'rgba(255, 255, 255, 0)')
    ctx.fillStyle = driftGrad
    ctx.beginPath()
    ctx.ellipse(rootX, rootY + 6 * scale, 64 * scale, 14 * scale, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  const nonWinter = 1 - weights.winter
  if (nonWinter > 0.02) {
    ctx.globalAlpha = nonWinter
    ctx.strokeStyle =
      weights.autumn > 0.5
        ? nightWeight > 0.5
          ? '#75492B'
          : '#A96B33'
        : nightWeight > 0.5
          ? '#295745'
          : '#498F66'
    ctx.lineCap = 'round'

    for (const item of flora) {
      const gx = rootX + item.offsetX
      const gy = rootY + item.offsetY + 4 * scale
      const wave = Math.sin(tick * 0.032 - item.offsetX * 0.035 + item.seed * 2) * 3.2 + windOffset * 0.16

      ctx.lineWidth = Math.max(1, 1.45 * scale)
      ctx.beginPath()
      ctx.moveTo(gx, gy)
      ctx.quadraticCurveTo(
        gx + item.curve * 0.45 + wave * 0.4,
        gy - item.height * 0.55,
        gx + item.curve + wave,
        gy - item.height,
      )
      ctx.stroke()

      if (weights.spring > 0.02 && item.seed > 0.72) {
        ctx.save()
        ctx.globalAlpha = weights.spring
        ctx.fillStyle = item.seed > 0.86 ? '#FFF3F6' : '#F6BFCF'
        ctx.beginPath()
        ctx.arc(gx + item.curve + wave, gy - item.height, 2.3 * scale, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }

      if (weights.summer * nightWeight > 0.02 && item.seed > 0.82) {
        ctx.save()
        ctx.globalAlpha = weights.summer * nightWeight * 0.85
        ctx.fillStyle = '#C9F27B'
        ctx.beginPath()
        ctx.arc(gx, gy - 4 * scale, 2.2 * scale, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }
    }
  }

  ctx.restore()
}
