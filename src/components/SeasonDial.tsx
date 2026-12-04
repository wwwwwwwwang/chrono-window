import { Calendar, RotateCcw } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { SEASON_ORDER, SEASON_THEMES } from '../data/seasons'
import type { SeasonId, SeasonPalette } from '../types/season'

interface SeasonDialProps {
  activeSeason: SeasonId
  dayOfYear: number
  maxDays: number
  isCustomDate: boolean
  palette: SeasonPalette
  onSelectSeason: (season: SeasonId) => void
  onChangeDayOfYear: (day: number) => void
  onResetToday: () => void
}

/**
 * 底部唯一轻量悬浮控制胶囊
 * 集中四季切换、可展开全年时间轴与回到今日
 */
export function SeasonDial({
  activeSeason,
  dayOfYear,
  maxDays,
  isCustomDate,
  palette,
  onSelectSeason,
  onChangeDayOfYear,
  onResetToday,
}: SeasonDialProps) {
  const [scrubberOpen, setScrubberOpen] = useState(false)

  return (
    <nav
      aria-label="四季与日期切换"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center gap-2.5 px-4 pb-5 sm:pb-7"
    >
      {/* 可展开的全年日期漫游滑块 */}
      <AnimatePresence>
        {scrubberOpen && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="pointer-events-auto w-full max-w-sm rounded-2xl px-4 py-3 backdrop-blur-xl"
            style={{
              backgroundColor: palette.glassBg,
              border: `1px solid ${palette.glassBorder}`,
              color: palette.ink,
            }}
          >
            <div className="mb-2 flex items-center justify-between text-xs">
              <span style={{ color: palette.mutedInk }}>漫游全年二十四节气</span>
              {isCustomDate && (
                <button
                  type="button"
                  onClick={onResetToday}
                  className="flex cursor-pointer items-center gap-1 font-medium transition-opacity hover:opacity-80"
                  style={{ color: palette.accent }}
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>回到今日</span>
                </button>
              )}
            </div>
            <input
              type="range"
              min={1}
              max={maxDays}
              value={dayOfYear}
              aria-label="全年日期滑块"
              onChange={(e) => onChangeDayOfYear(Number(e.target.value))}
              className="season-scrubber w-full"
              style={{ color: palette.accent }}
            />
            <div
              className="mt-2.5 flex items-center justify-between border-t pt-2 text-[11px]"
              style={{
                borderColor: `${palette.ink}14`,
                color: palette.mutedInk,
              }}
            >
              <span>岁时窗 · Chrono-Window</span>
              <span>四季随日流转</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 主季节拨盘胶囊 */}
      <div
        className="pointer-events-auto flex items-center gap-0.5 rounded-full px-1.5 py-1 backdrop-blur-xl"
        style={{
          backgroundColor: palette.glassBg,
          border: `1px solid ${palette.glassBorder}`,
          color: palette.ink,
        }}
      >
        {SEASON_ORDER.map((id) => {
          const item = SEASON_THEMES[id]
          const isActive = id === activeSeason
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectSeason(id)}
              aria-pressed={isActive}
              className="relative cursor-pointer rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 sm:px-4"
              style={{
                color: isActive ? palette.ink : palette.mutedInk,
              }}
            >
              {isActive && (
                <motion.span
                  layoutId="season-active-pill"
                  transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                  className="absolute inset-0 rounded-full"
                  style={{
                    backgroundColor: `${palette.accent}2B`,
                  }}
                />
              )}
              <span className="font-serif-poetic relative z-10">{item.label}</span>
            </button>
          )
        })}

        <button
          type="button"
          onClick={() => setScrubberOpen((prev) => !prev)}
          aria-expanded={scrubberOpen}
          aria-label="展开或收起日期时间轴"
          title="选择任意日期"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-colors duration-200 hover:opacity-80"
          style={{
            color: scrubberOpen || isCustomDate ? palette.accent : palette.mutedInk,
          }}
        >
          <Calendar className="h-3.5 w-3.5" />
        </button>

        {isCustomDate && !scrubberOpen && (
          <button
            type="button"
            onClick={onResetToday}
            aria-label="回到今日"
            title="回到今日"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-transform hover:scale-105 active:scale-95"
            style={{ color: palette.accent }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </nav>
  )
}
