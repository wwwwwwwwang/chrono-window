import { useMotionValueEvent, useScroll, useSpring } from 'motion/react'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ambientSynth } from './audio/ambientSynth'
import { SeasonCanvas } from './canvas/SeasonCanvas'
import { HeroPoem } from './components/HeroPoem'
import { SeasonDial } from './components/SeasonDial'
import { TopBar } from './components/TopBar'
import { SEASON_THEMES } from './data/seasons'
import type { SeasonId, TimeOfDay } from './types/season'
import {
  dateFromDayOfYear,
  formatDateLabel,
  getDayOfYear,
  getDaysInYear,
  resolveDateContext,
  resolveDefaultTimeOfDay,
} from './utils/solarTerms'

/**
 * 岁时窗主应用
 * - 默认按设备时钟自动同步昼夜（含跨日出/日落整点自动切换）与今日节气
 * - 滚轮/滑动丝滑漫游 365 天，点击四季胶囊直接定格目标文案、仅背景流转过渡
 */
export function App() {
  const [clockNow, setClockNow] = useState(() => new Date())
  const todayDayOfYear = useMemo(() => getDayOfYear(clockNow), [clockNow])
  const currentYear = clockNow.getFullYear()
  const maxDays = useMemo(() => getDaysInYear(currentYear), [currentYear])

  // 默认随本地时间自动判断昼夜；手动点击切换按钮后保持手动选择
  const [selectedDayOfYear, setSelectedDayOfYear] = useState<number>(todayDayOfYear)
  const [manualTimeOfDay, setManualTimeOfDay] = useState<TimeOfDay | null>(null)
  const timeOfDay = manualTimeOfDay ?? resolveDefaultTimeOfDay(clockNow)
  const [audioEnabled, setAudioEnabled] = useState(false)

  // 每分钟同步一次系统时间，支持长期挂机时自动跨过清晨/日落与零点
  useEffect(() => {
    const timer = window.setInterval(() => {
      setClockNow(new Date())
    }, 60_000)
    return () => window.clearInterval(timer)
  }, [])

  // 滚动驱动状态：420dvh 长卷映射至 1..maxDays
  const scrollReadyRef = useRef(false)
  const jumpTargetDayRef = useRef<number | null>(null)
  const jumpTimeoutRef = useRef<number | null>(null)

  const { scrollYProgress } = useScroll()
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 95,
    damping: 24,
    restDelta: 0.0005,
  })

  const dayToScrollTop = useCallback(
    (day: number) => {
      const scrollableHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
      const ratio = (day - 1) / Math.max(1, maxDays - 1)
      return ratio * scrollableHeight
    },
    [maxDays],
  )

  const clearJumpLock = useCallback(() => {
    jumpTargetDayRef.current = null
    if (jumpTimeoutRef.current !== null) {
      window.clearTimeout(jumpTimeoutRef.current)
      jumpTimeoutRef.current = null
    }
  }, [])

  const scrollToDay = useCallback(
    (day: number, behavior: ScrollBehavior = 'smooth') => {
      const clampedDay = Math.max(1, Math.min(maxDays, Math.round(day)))
      setSelectedDayOfYear(clampedDay)

      if (behavior === 'smooth') {
        // 平滑跳季期间锁定文字至目标日，直至滚抵目标（或最长 2800ms 兜底 / 用户手动打断）
        clearJumpLock()
        jumpTargetDayRef.current = clampedDay
        jumpTimeoutRef.current = window.setTimeout(clearJumpLock, 2800)
      } else {
        clearJumpLock()
      }

      window.scrollTo({
        top: dayToScrollTop(clampedDay),
        behavior,
      })
    },
    [clearJumpLock, dayToScrollTop, maxDays],
  )

  // 若用户主动滚轮、触控或滚动自然结束，解除跳季锁定
  useEffect(() => {
    const cancelLock = () => clearJumpLock()
    window.addEventListener('wheel', cancelLock, { passive: true })
    window.addEventListener('touchstart', cancelLock, { passive: true })
    window.addEventListener('scrollend', cancelLock, { passive: true })
    return () => {
      window.removeEventListener('wheel', cancelLock)
      window.removeEventListener('touchstart', cancelLock)
      window.removeEventListener('scrollend', cancelLock)
      clearJumpLock()
    }
  }, [clearJumpLock])

  // 首次挂载立即定位至今日对应的滚动位置
  useLayoutEffect(() => {
    const initialRatio = (todayDayOfYear - 1) / Math.max(1, maxDays - 1)
    const top = dayToScrollTop(todayDayOfYear)
    window.scrollTo({ top, behavior: 'instant' as ScrollBehavior })
    smoothProgress.jump(initialRatio)
    const raf = requestAnimationFrame(() => {
      scrollReadyRef.current = true
    })
    return () => cancelAnimationFrame(raf)
  }, [dayToScrollTop, maxDays, smoothProgress, todayDayOfYear])

  // 监听滚动进度更新文案
  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    if (!scrollReadyRef.current) return
    const nextDay = Math.max(1, Math.min(maxDays, Math.round(1 + latest * (maxDays - 1))))
    if (jumpTargetDayRef.current !== null) {
      if (Math.abs(nextDay - jumpTargetDayRef.current) <= 1) {
        clearJumpLock()
      } else {
        return
      }
    }
    setSelectedDayOfYear((prev) => (prev === nextDay ? prev : nextDay))
  })

  const activeDate = useMemo(
    () => dateFromDayOfYear(currentYear, selectedDayOfYear),
    [currentYear, selectedDayOfYear],
  )
  const dateContext = useMemo(() => resolveDateContext(activeDate), [activeDate])
  const theme = SEASON_THEMES[dateContext.season]
  const palette = theme.palette[timeOfDay]
  const isCustomDate = selectedDayOfYear !== todayDayOfYear

  // 季节切换时同步环境音色与浏览器 theme-color
  useEffect(() => {
    ambientSynth.setSeason(dateContext.season)
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) {
      meta.setAttribute('content', palette.skyTop)
    }
  }, [dateContext.season, palette.skyTop])

  useEffect(() => {
    return () => ambientSynth.stop()
  }, [])

  const handleToggleAudio = () => {
    if (audioEnabled) {
      ambientSynth.stop()
      setAudioEnabled(false)
    } else {
      ambientSynth.start(dateContext.season)
      setAudioEnabled(true)
    }
  }

  return (
    <div
      className="relative h-[420dvh] w-full transition-colors duration-700"
      style={{ backgroundColor: palette.skyTop }}
    >
      <div className="sticky top-0 h-dvh w-full overflow-hidden">
        {/* 全屏 60fps 四季自然物理交互画布 */}
        <SeasonCanvas
          season={dateContext.season}
          dayOfYear={selectedDayOfYear}
          maxDays={maxDays}
          timeOfDay={timeOfDay}
          smoothProgress={smoothProgress}
          onTreeTap={() => ambientSynth.playTreeRustle()}
          onRipple={() => ambientSynth.playWaterDrop()}
        />

        {/* 右上角仅保留昼夜切换与声音开关 */}
        <TopBar
          timeOfDay={timeOfDay}
          audioEnabled={audioEnabled}
          palette={palette}
          onToggleTimeOfDay={() => setManualTimeOfDay(timeOfDay === 'day' ? 'night' : 'day')}
          onToggleAudio={handleToggleAudio}
        />

        {/* 中央诗意节气与日期展示 */}
        <HeroPoem
          dateLabel={formatDateLabel(activeDate)}
          theme={theme}
          solarTerm={dateContext.solarTerm}
          palette={palette}
        />

        {/* 底部轻量悬浮控制胶囊 */}
        <SeasonDial
          activeSeason={dateContext.season}
          dayOfYear={selectedDayOfYear}
          maxDays={maxDays}
          isCustomDate={isCustomDate}
          palette={palette}
          onSelectSeason={(s: SeasonId) => scrollToDay(SEASON_THEMES[s].representativeDayOfYear, 'smooth')}
          onChangeDayOfYear={(day: number) => scrollToDay(day, 'instant' as ScrollBehavior)}
          onResetToday={() => scrollToDay(todayDayOfYear, 'smooth')}
        />
      </div>
    </div>
  )
}

export default App
