import type { MotionValue } from 'motion/react'
import { useEffect, useRef } from 'react'
import { SEASON_THEMES } from '../data/seasons'
import type { SeasonId, TimeOfDay } from '../types/season'
import { computeSmoothSeasonWeights } from '../utils/solarTerms'
import { blendSeasonDayNight } from './colorLerp'
import {
  drawFirefly,
  drawGinkgoLeaf,
  drawMapleLeaf,
  drawPetal,
  drawSnowflake,
} from './particleShapes'
import {
  applyWindOffset,
  buildTreeGeometry,
  drawSeasonalTree,
  type TreeGeometry,
} from './seasonalTree'

interface SeasonCanvasProps {
  season: SeasonId
  dayOfYear: number
  maxDays: number
  timeOfDay: TimeOfDay
  /** Motion 阻尼滚动进度 (0..1)，逐帧平滑驱动四季权重、太阳轨迹与风力 */
  smoothProgress?: MotionValue<number>
  /** 点击树冠与水面涟漪时的轻量音效回调 */
  onTreeTap?: () => void
  onRipple?: () => void
}

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  color: string
  alpha: number
  fade: number
  season: SeasonId
  timeOfDay: TimeOfDay
  rotation: number
  vRot: number
  phase: number
  phaseSpeed: number
  variant: number
}

interface Ripple {
  x: number
  y: number
  radius: number
  maxRadius: number
  alpha: number
}

interface Star {
  x: number
  y: number
  r: number
  phase: number
}

/**
 * 全屏 60fps 四季物理交互画布
 * - 连续权重融合：跨季节滚动无跳变、无风力抽搐
 * - 轻抚或轻点树梢可摇动树冠并抖落花瓣/秋叶/雪花
 * - 夏夜萤火虫趋光伴游，春夏秋轻点水面泛起涟漪
 */
export function SeasonCanvas({
  season,
  dayOfYear,
  maxDays,
  timeOfDay,
  smoothProgress,
  onTreeTap,
  onRipple,
}: SeasonCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const seasonRef = useRef(season)
  const maxDaysRef = useRef(maxDays)
  const dayOfYearRef = useRef(Math.min(365, Math.round((dayOfYear / Math.max(1, maxDays)) * 365)))
  const timeRef = useRef(timeOfDay)
  const smoothProgressRef = useRef(smoothProgress)
  const onTreeTapRef = useRef(onTreeTap)
  const onRippleRef = useRef(onRipple)
  const prevContinuousDayRef = useRef<number | null>(null)

  const gustRef = useRef(0)
  const ripplesRef = useRef<Ripple[]>([])
  const particlesRef = useRef<Particle[]>([])
  const fadingParticlesRef = useRef<Particle[]>([])
  const starsRef = useRef<Star[]>([])
  const treeRef = useRef<TreeGeometry | null>(null)
  const treePhysicsRef = useRef({
    windOffset: 0,
    windVel: 0,
    lanternAngle: 0,
    lanternVel: 0,
    shedCooldown: 0,
  })

  // 连续视觉渐变状态（四季权重与昼夜权重）
  const transitionRef = useRef({
    weights: {
      spring: season === 'spring' ? 1 : 0,
      summer: season === 'summer' ? 1 : 0,
      autumn: season === 'autumn' ? 1 : 0,
      winter: season === 'winter' ? 1 : 0,
    } as Record<SeasonId, number>,
    nightWeight: timeOfDay === 'night' ? 1 : 0,
  })

  const pointerRef = useRef({
    x: -9999,
    y: -9999,
    vx: 0,
    vy: 0,
    active: false,
    lastMoveAt: 0,
  })

  const createParticles = (
    width: number,
    height: number,
    targetSeason: SeasonId,
    targetTime: TimeOfDay,
    initialFade = 1,
  ): Particle[] => {
    const palette = SEASON_THEMES[targetSeason].palette[targetTime]
    const areaFactor = Math.min(1.25, Math.max(0.55, (width * height) / (1280 * 800)))
    const baseCount =
      targetSeason === 'winter'
        ? 90
        : targetSeason === 'summer' && targetTime === 'night'
          ? 42
          : targetSeason === 'summer'
            ? 50
            : 58
    const count = Math.round(baseCount * areaFactor)

    const list: Particle[] = []
    for (let i = 0; i < count; i++) {
      const color = palette.particles[i % palette.particles.length]
      let size = 4 + Math.random() * 6
      let vy = 0.5 + Math.random() * 1.1
      let vx = (Math.random() - 0.35) * 0.7

      if (targetSeason === 'summer' && targetTime === 'night') {
        size = 2.2 + Math.random() * 2.6
        vx = (Math.random() - 0.5) * 0.55
        vy = (Math.random() - 0.5) * 0.55
      } else if (targetSeason === 'summer' && targetTime === 'day') {
        size = 1.8 + Math.random() * 2.5
        vy = -0.15 + Math.random() * 0.4
        vx = (Math.random() - 0.5) * 0.35
      } else if (targetSeason === 'autumn') {
        size = 6 + Math.random() * 7.5
        vy = 0.8 + Math.random() * 1.2
        vx = -0.3 + Math.random() * 0.8
      } else if (targetSeason === 'winter') {
        size = 1.8 + Math.random() * 5.2
        vy = 0.6 + Math.random() * 1.5
        vx = (Math.random() - 0.5) * 0.6
      }

      list.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx,
        vy,
        size,
        color,
        alpha: 0.45 + Math.random() * 0.5,
        fade: initialFade,
        season: targetSeason,
        timeOfDay: targetTime,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.03,
        phase: Math.random() * Math.PI * 2,
        phaseSpeed: 0.018 + Math.random() * 0.03,
        variant: i % 3,
      })
    }
    return list
  }

  useEffect(() => {
    maxDaysRef.current = maxDays
    dayOfYearRef.current = Math.max(1, Math.min(365, Math.round((dayOfYear / Math.max(1, maxDays)) * 365)))
  }, [dayOfYear, maxDays])

  useEffect(() => {
    smoothProgressRef.current = smoothProgress
    onTreeTapRef.current = onTreeTap
    onRippleRef.current = onRipple
  }, [smoothProgress, onTreeTap, onRipple])

  // 季节或昼夜变更时平滑过渡粒子池（不施加突变风力脉冲，彻底杜绝跨季抽搐）
  const hasMountedRef = useRef(false)
  useEffect(() => {
    seasonRef.current = season
    timeRef.current = timeOfDay

    const canvas = canvasRef.current
    if (!canvas) return
    const width = canvas.clientWidth || window.innerWidth
    const height = canvas.clientHeight || window.innerHeight

    if (hasMountedRef.current) {
      const kept = particlesRef.current.slice(0, 60)
      fadingParticlesRef.current = [...fadingParticlesRef.current.slice(-80), ...kept]
      particlesRef.current = createParticles(width, height, season, timeOfDay, 0)
    } else {
      hasMountedRef.current = true
      particlesRef.current = createParticles(width, height, season, timeOfDay, 1)
    }
  }, [season, timeOfDay])

  const isPointerOverTree = (x: number, y: number, tree: TreeGeometry | null): tree is TreeGeometry => {
    if (!tree) return false
    const hitX = Math.abs(x - (tree.rootX - 18 * tree.scale)) < 160 * tree.scale
    const hitY = y < tree.rootY + 24 && y > tree.rootY - 315 * tree.scale
    return hitX && hitY
  }

  const shedFromTreeCanopy = (count: number, baseVx: number, spreadVx: number) => {
    const tree = treeRef.current
    const list = particlesRef.current
    if (!tree || tree.canopy.length === 0 || list.length === 0) return
    const total = Math.min(count, list.length)
    for (let i = 0; i < total; i++) {
      const p = list[Math.floor(Math.random() * list.length)]
      const node = tree.canopy[Math.floor(Math.random() * tree.canopy.length)]
      const pos = applyWindOffset(node.x, node.y, node.swayWeight, treePhysicsRef.current.windOffset)
      p.x = tree.rootX + pos.x + (Math.random() - 0.5) * 16
      p.y = tree.rootY + pos.y + (Math.random() - 0.5) * 12
      p.vx = baseVx + (Math.random() - 0.5) * spreadVx
      p.vy = 0.7 + Math.random() * 1.3
    }
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let width = window.innerWidth
    let height = window.innerHeight
    let dpr = Math.min(window.devicePixelRatio || 1, 2)

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 2)

      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const starCount = Math.round(Math.min(75, (width * height) / 18000))
      starsRef.current = Array.from({ length: starCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height * 0.68,
        r: 0.7 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
      }))

      particlesRef.current = createParticles(width, height, seasonRef.current, timeRef.current)
      treeRef.current = buildTreeGeometry(width, height)
    }

    resize()
    window.addEventListener('resize', resize)

    const handlePointerMove = (e: PointerEvent) => {
      const prev = pointerRef.current
      const dx = prev.x > -1000 ? e.clientX - prev.x : 0
      const dy = prev.y > -1000 ? e.clientY - prev.y : 0
      pointerRef.current = {
        x: e.clientX,
        y: e.clientY,
        vx: Math.max(-24, Math.min(24, dx)),
        vy: Math.max(-24, Math.min(24, dy)),
        active: true,
        lastMoveAt: performance.now(),
      }

      if (isPointerOverTree(e.clientX, e.clientY, treeRef.current)) {
        treePhysicsRef.current.windVel += Math.max(-3.2, Math.min(3.2, dx * 0.1))
        treePhysicsRef.current.lanternVel += Math.max(-0.035, Math.min(0.035, dx * 0.0012))

        const now = performance.now()
        if (now - treePhysicsRef.current.shedCooldown > 90) {
          treePhysicsRef.current.shedCooldown = now
          shedFromTreeCanopy(1, dx * 0.14, 1.4)
        }
      }
    }

    const handlePointerDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement | null)?.closest('button, input, a')) return

      pointerRef.current.x = e.clientX
      pointerRef.current.y = e.clientY
      pointerRef.current.active = true
      pointerRef.current.lastMoveAt = performance.now()

      const hitTree = isPointerOverTree(e.clientX, e.clientY, treeRef.current)
      if (hitTree) {
        const rootX = treeRef.current?.rootX ?? e.clientX
        treePhysicsRef.current.windVel += (e.clientX < rootX ? 1 : -1) * 3.2
        treePhysicsRef.current.lanternVel += 0.045
        shedFromTreeCanopy(8, 0, 2.4)
        onTreeTapRef.current?.()
      } else if (seasonRef.current !== 'winter') {
        ripplesRef.current.push({
          x: e.clientX,
          y: e.clientY,
          radius: 4,
          maxRadius: Math.min(140, Math.max(85, width * 0.12)),
          alpha: 0.5,
        })
        onRippleRef.current?.()
      }
    }

    const handlePointerLeave = () => {
      pointerRef.current.active = false
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    window.addEventListener('pointerdown', handlePointerDown, { passive: true })
    window.addEventListener('pointerleave', handlePointerLeave)

    let rafId = 0
    let tick = 0

    const renderFrame = () => {
      tick += prefersReducedMotion ? 0.25 : 1
      const currentSeason = seasonRef.current
      const currentTime = timeRef.current
      const palette = SEASON_THEMES[currentSeason].palette[currentTime]

      gustRef.current *= 0.965
      if (gustRef.current < 0.008) gustRef.current = 0

      pointerRef.current.vx *= 0.88
      pointerRef.current.vy *= 0.88

      // 0. 读取阻尼滚动进度并连续插值四季权重与天体弧线
      const ease = prefersReducedMotion ? 0.35 : 0.085
      const tr = transitionRef.current

      const scrollP = smoothProgressRef.current ? smoothProgressRef.current.get() : null
      const clampedP = scrollP !== null ? Math.max(0, Math.min(1, scrollP)) : 0.5
      const continuousDay =
        scrollP !== null ? 1 + clampedP * Math.max(1, maxDaysRef.current - 1) : dayOfYearRef.current

      if (prevContinuousDayRef.current !== null && scrollP !== null) {
        const deltaDay = continuousDay - prevContinuousDayRef.current
        if (Math.abs(deltaDay) > 0.03) {
          treePhysicsRef.current.windVel += Math.max(-0.7, Math.min(0.7, deltaDay * 0.08))
          treePhysicsRef.current.lanternVel += Math.max(-0.012, Math.min(0.012, deltaDay * 0.0012))
          gustRef.current = Math.min(0.95, Math.max(gustRef.current, Math.abs(deltaDay) * 0.025))
        }
      }
      prevContinuousDayRef.current = continuousDay

      const targetWeights =
        scrollP !== null
          ? computeSmoothSeasonWeights(continuousDay)
          : {
              spring: currentSeason === 'spring' ? 1 : 0,
              summer: currentSeason === 'summer' ? 1 : 0,
              autumn: currentSeason === 'autumn' ? 1 : 0,
              winter: currentSeason === 'winter' ? 1 : 0,
            }

      const seasonsList: SeasonId[] = ['spring', 'summer', 'autumn', 'winter']
      let weightSum = 0
      for (const s of seasonsList) {
        tr.weights[s] += (targetWeights[s] - tr.weights[s]) * ease
        weightSum += tr.weights[s]
      }
      if (weightSum > 0) {
        for (const s of seasonsList) {
          tr.weights[s] /= weightSum
        }
      }

      const targetNight = currentTime === 'night' ? 1 : 0
      tr.nightWeight += (targetNight - tr.nightWeight) * ease

      const weightTuple: [number, number, number, number] = [
        tr.weights.spring,
        tr.weights.summer,
        tr.weights.autumn,
        tr.weights.winter,
      ]
      const skyTopCss = blendSeasonDayNight(
        [
          SEASON_THEMES.spring.palette.day.skyTop,
          SEASON_THEMES.summer.palette.day.skyTop,
          SEASON_THEMES.autumn.palette.day.skyTop,
          SEASON_THEMES.winter.palette.day.skyTop,
        ],
        [
          SEASON_THEMES.spring.palette.night.skyTop,
          SEASON_THEMES.summer.palette.night.skyTop,
          SEASON_THEMES.autumn.palette.night.skyTop,
          SEASON_THEMES.winter.palette.night.skyTop,
        ],
        weightTuple,
        tr.nightWeight,
      )
      const skyBottomCss = blendSeasonDayNight(
        [
          SEASON_THEMES.spring.palette.day.skyBottom,
          SEASON_THEMES.summer.palette.day.skyBottom,
          SEASON_THEMES.autumn.palette.day.skyBottom,
          SEASON_THEMES.winter.palette.day.skyBottom,
        ],
        [
          SEASON_THEMES.spring.palette.night.skyBottom,
          SEASON_THEMES.summer.palette.night.skyBottom,
          SEASON_THEMES.autumn.palette.night.skyBottom,
          SEASON_THEMES.winter.palette.night.skyBottom,
        ],
        weightTuple,
        tr.nightWeight,
      )
      const horizonCss = blendSeasonDayNight(
        [
          SEASON_THEMES.spring.palette.day.horizon,
          SEASON_THEMES.summer.palette.day.horizon,
          SEASON_THEMES.autumn.palette.day.horizon,
          SEASON_THEMES.winter.palette.day.horizon,
        ],
        [
          SEASON_THEMES.spring.palette.night.horizon,
          SEASON_THEMES.summer.palette.night.horizon,
          SEASON_THEMES.autumn.palette.night.horizon,
          SEASON_THEMES.winter.palette.night.horizon,
        ],
        weightTuple,
        tr.nightWeight,
      )

      // 1. 绘制连续渐变天空
      const skyGrad = ctx.createLinearGradient(0, 0, 0, height)
      skyGrad.addColorStop(0, skyTopCss)
      skyGrad.addColorStop(1, skyBottomCss)
      ctx.fillStyle = skyGrad
      ctx.fillRect(0, 0, width, height)

      // 2. 夜间星月与白昼日光随滚动在天际划过弧线
      if (tr.nightWeight > 0.01) {
        for (const star of starsRef.current) {
          const twinkle = (0.28 + 0.55 * (0.5 + 0.5 * Math.sin(tick * 0.02 + star.phase))) * tr.nightWeight
          ctx.fillStyle = `rgba(255, 255, 255, ${twinkle})`
          ctx.beginPath()
          ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2)
          ctx.fill()
        }

        const moonX = width * (0.84 - 0.62 * clampedP)
        const moonY = height * (0.25 - Math.sin(clampedP * Math.PI) * 0.11)
        const moonGlow = ctx.createRadialGradient(moonX, moonY, 6, moonX, moonY, 54)
        moonGlow.addColorStop(0, `rgba(240, 246, 255, ${0.38 * tr.nightWeight})`)
        moonGlow.addColorStop(0.4, `rgba(220, 234, 255, ${0.12 * tr.nightWeight})`)
        moonGlow.addColorStop(1, 'rgba(220, 234, 255, 0)')
        ctx.fillStyle = moonGlow
        ctx.beginPath()
        ctx.arc(moonX, moonY, 54, 0, Math.PI * 2)
        ctx.fill()

        ctx.save()
        ctx.globalAlpha = 0.82 * tr.nightWeight
        ctx.fillStyle = '#F3F7FF'
        ctx.beginPath()
        ctx.arc(moonX, moonY, 13, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }

      const dayWeight = 1 - tr.nightWeight
      if (dayWeight > 0.01) {
        const sunX = width * (0.18 + 0.66 * clampedP)
        const sunY = height * (0.27 - Math.sin(clampedP * Math.PI) * 0.14)
        const sunGrad = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, Math.min(width, height) * 0.45)
        sunGrad.addColorStop(0, `rgba(255, 250, 232, ${0.55 * dayWeight})`)
        sunGrad.addColorStop(0.4, `rgba(255, 245, 214, ${0.15 * dayWeight})`)
        sunGrad.addColorStop(1, 'rgba(255, 245, 214, 0)')
        ctx.fillStyle = sunGrad
        ctx.fillRect(0, 0, width, height)

        if (tr.weights.summer > 0.01) {
          ctx.save()
          for (let b = 0; b < 3; b++) {
            const sway = Math.sin(tick * 0.008 + b) * 30
            ctx.fillStyle = `rgba(255, 253, 235, ${0.07 * dayWeight * tr.weights.summer})`
            ctx.beginPath()
            ctx.moveTo(sunX - 40 + b * 45, 0)
            ctx.lineTo(sunX + 45 + b * 45, 0)
            ctx.lineTo(width * (0.18 + b * 0.24) + sway, height)
            ctx.lineTo(width * (0.04 + b * 0.24) + sway, height)
            ctx.closePath()
            ctx.fill()
          }
          ctx.restore()
        }
      }

      // 3. 远山层叠剪影
      ctx.save()
      ctx.fillStyle = horizonCss
      ctx.globalAlpha = 0.32 + tr.nightWeight * 0.13
      ctx.beginPath()
      ctx.moveTo(0, height)
      ctx.lineTo(0, height * 0.78)
      ctx.quadraticCurveTo(width * 0.22, height * 0.69, width * 0.48, height * 0.76)
      ctx.quadraticCurveTo(width * 0.76, height * 0.83, width, height * 0.72)
      ctx.lineTo(width, height)
      ctx.closePath()
      ctx.fill()
      ctx.restore()

      // 4. 绘制岁时古树与风摆物理
      if (treeRef.current) {
        const tp = treePhysicsRef.current
        const targetWind =
          (prefersReducedMotion ? 1.5 : 5.0) * Math.sin(tick * 0.014) + gustRef.current * 14
        const windSpring = (targetWind - tp.windOffset) * 0.042
        tp.windVel = (tp.windVel + windSpring) * 0.88
        tp.windOffset += tp.windVel

        const targetAngle = -tp.windVel * 0.015 + Math.sin(tick * 0.022) * 0.06
        tp.lanternVel = (tp.lanternVel + (targetAngle - tp.lanternAngle) * 0.06) * 0.92
        tp.lanternAngle = Math.max(-0.48, Math.min(0.48, tp.lanternAngle + tp.lanternVel))

        const continuousDayIndex = Math.max(
          1,
          Math.min(365, Math.round((continuousDay / Math.max(1, maxDaysRef.current)) * 365)),
        )
        drawSeasonalTree(
          ctx,
          treeRef.current,
          tr.weights,
          tr.nightWeight,
          continuousDayIndex,
          tick,
          tp.windOffset,
          tp.lanternAngle,
        )
      }

      // 5. 水波纹
      for (let i = ripplesRef.current.length - 1; i >= 0; i--) {
        const rp = ripplesRef.current[i]
        rp.radius += 2.2
        rp.alpha *= 0.965
        ctx.save()
        ctx.strokeStyle = palette.accent
        ctx.globalAlpha = rp.alpha
        ctx.lineWidth = 1.4
        ctx.beginPath()
        ctx.ellipse(rp.x, rp.y, rp.radius, rp.radius * 0.45, 0, 0, Math.PI * 2)
        ctx.stroke()
        ctx.restore()
        if (rp.alpha < 0.02 || rp.radius > rp.maxRadius) {
          ripplesRef.current.splice(i, 1)
        }
      }

      // 6. 四季粒子与柔和淡出队列
      const ptr = pointerRef.current
      const pointerFresh = ptr.active && performance.now() - ptr.lastMoveAt < 3500
      const speedScale = prefersReducedMotion ? 0.25 : 1

      const stepAndDrawList = (list: Particle[], isDying: boolean) => {
        for (let i = list.length - 1; i >= 0; i--) {
          const p = list[i]
          if (isDying) {
            p.fade -= prefersReducedMotion ? 0.06 : 0.018
            if (p.fade <= 0.01) {
              list.splice(i, 1)
              continue
            }
          } else if (p.fade < 1) {
            p.fade = Math.min(1, p.fade + (prefersReducedMotion ? 0.1 : 0.024))
          }

          p.phase += p.phaseSpeed * speedScale
          p.rotation += p.vRot * speedScale
          const pSeason = p.season
          const pTime = p.timeOfDay

          if (pSeason === 'summer' && pTime === 'night') {
            p.vx += (Math.random() - 0.5) * 0.04
            p.vy += (Math.random() - 0.5) * 0.04
            if (pointerFresh && !isDying) {
              const dx = ptr.x - p.x
              const dy = ptr.y - p.y
              const dist = Math.hypot(dx, dy)
              if (dist > 28 && dist < 260) {
                p.vx += (dx / dist) * 0.08
                p.vy += (dy / dist) * 0.08
              }
            }
            p.vx = Math.max(-1.6, Math.min(1.6, p.vx * 0.985))
            p.vy = Math.max(-1.6, Math.min(1.6, p.vy * 0.985))
            p.x += p.vx * speedScale
            p.y += p.vy * speedScale

            if (!isDying) {
              if (p.x < -20) p.x = width + 20
              if (p.x > width + 20) p.x = -20
              if (p.y < -20) p.y = height + 20
              if (p.y > height + 20) p.y = -20
            }

            const glow = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(p.phase * 1.4))) * p.fade
            ctx.save()
            ctx.translate(p.x, p.y)
            drawFirefly(ctx, p.size, p.color, glow)
            ctx.restore()
            continue
          }

          const ambientWind = Math.sin(tick * 0.012 + p.phase) * 0.35 + gustRef.current * 1.8
          if (pointerFresh && !isDying) {
            const dx = p.x - ptr.x
            const dy = p.y - ptr.y
            const dist = Math.hypot(dx, dy)
            if (dist < 130 && dist > 1) {
              const force = (1 - dist / 130) * 0.65
              p.vx += (dx / dist) * force + ptr.vx * 0.045
              p.vy += (dy / dist) * force + ptr.vy * 0.035
              p.vRot += ptr.vx * 0.002
            }
          }

          p.x += (p.vx + ambientWind) * speedScale
          p.y += p.vy * speedScale
          p.vx *= 0.96
          if (pSeason === 'summer' && pTime === 'day') {
            p.vy = p.vy * 0.96 + Math.sin(p.phase) * 0.25 * 0.04
          } else {
            const targetVy = pSeason === 'winter' ? 0.85 + p.size * 0.12 : 0.75 + p.size * 0.08
            p.vy = p.vy * 0.96 + targetVy * 0.04
          }
          p.vRot *= 0.985

          if (!isDying) {
            if (p.y > height + 24) {
              p.y = -24
              p.x = Math.random() * width
            } else if (p.y < -28) {
              p.y = height + 20
            }
            if (p.x > width + 28) p.x = -24
            if (p.x < -28) p.x = width + 24
          }

          const finalAlpha = p.alpha * p.fade
          ctx.save()
          ctx.translate(p.x, p.y)
          ctx.rotate(p.rotation)
          if (pSeason === 'spring') {
            drawPetal(ctx, p.size, p.color, finalAlpha, p.phase)
          } else if (pSeason === 'autumn') {
            if (p.variant === 0) {
              drawGinkgoLeaf(ctx, p.size, p.color, finalAlpha, p.phase)
            } else {
              drawMapleLeaf(ctx, p.size, p.color, finalAlpha, p.phase)
            }
          } else if (pSeason === 'winter') {
            drawSnowflake(ctx, p.size, p.color, finalAlpha, p.variant === 0)
          } else {
            ctx.globalAlpha = finalAlpha * (0.4 + 0.4 * Math.sin(p.phase))
            ctx.fillStyle = p.color
            ctx.beginPath()
            ctx.arc(0, 0, p.size, 0, Math.PI * 2)
            ctx.fill()
          }
          ctx.restore()
        }
      }

      stepAndDrawList(fadingParticlesRef.current, true)
      stepAndDrawList(particlesRef.current, false)

      rafId = requestAnimationFrame(renderFrame)
    }

    rafId = requestAnimationFrame(renderFrame)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerdown', handlePointerDown)
      window.removeEventListener('pointerleave', handlePointerLeave)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 h-full w-full touch-pan-y select-none"
    />
  )
}
