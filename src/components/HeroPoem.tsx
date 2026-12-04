import { AnimatePresence, motion } from 'motion/react'
import type { SeasonPalette, SeasonTheme, SolarTermInfo } from '../types/season'

interface HeroPoemProps {
  dateLabel: string
  theme: SeasonTheme
  solarTerm: SolarTermInfo
  palette: SeasonPalette
}

/**
 * 极简诗意节气展示区
 * 将日期、节气大字与应景短诗统一整合至视觉中心；使用 popLayout 避免快速滚动跨季时队列阻塞抖动
 */
export function HeroPoem({ dateLabel, theme, solarTerm, palette }: HeroPoemProps) {
  return (
    <main className="pointer-events-none relative z-10 flex h-full w-full flex-col justify-center px-7 pb-20 pt-16 sm:px-14 md:px-20">
      <div className="max-w-lg">
        {/* 日期与季节整合于主区顶部，等宽数字确保滚动变换时不跳动 */}
        <p
          className="mb-2.5 text-xs font-medium tabular-nums tracking-wider transition-colors duration-700 sm:mb-3 sm:text-sm"
          style={{ color: palette.mutedInk }}
        >
          {dateLabel}
          <span aria-hidden="true" className="mx-2 opacity-40">
            ·
          </span>
          <span style={{ color: palette.accent }}>{theme.label}</span>
        </p>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={solarTerm.name}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* 节气主标题 */}
            <h1
              className="font-serif-poetic text-5xl font-bold tracking-tight transition-colors duration-700 sm:text-7xl md:text-8xl"
              style={{ color: palette.ink }}
            >
              {solarTerm.name}
            </h1>

            {/* 应景诗句 */}
            <p
              className="font-serif-poetic mt-3.5 text-base leading-relaxed opacity-85 transition-colors duration-700 sm:mt-5 sm:text-xl"
              style={{ color: palette.ink }}
            >
              {solarTerm.verse}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>
    </main>
  )
}
