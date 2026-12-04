import { Moon, Sun, Volume2, VolumeX } from 'lucide-react'
import type { SeasonPalette, TimeOfDay } from '../types/season'

interface TopBarProps {
  timeOfDay: TimeOfDay
  audioEnabled: boolean
  palette: SeasonPalette
  onToggleTimeOfDay: () => void
  onToggleAudio: () => void
}

/**
 * 极简右上角控制组
 * 仅保留昼夜切换与环境音开关，让顶部视区彻底留白
 */
export function TopBar({
  timeOfDay,
  audioEnabled,
  palette,
  onToggleTimeOfDay,
  onToggleAudio,
}: TopBarProps) {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-end px-5 pt-5 sm:px-10 sm:pt-7">
      <div className="pointer-events-auto flex shrink-0 items-center gap-1 sm:gap-1.5">
        <button
          type="button"
          onClick={onToggleTimeOfDay}
          aria-label={timeOfDay === 'day' ? '切换至夜色氛围' : '切换至白昼氛围'}
          title={timeOfDay === 'day' ? '夜色' : '白昼'}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-colors duration-200 hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 sm:h-9 sm:w-9"
          style={{ color: palette.ink }}
        >
          {timeOfDay === 'day' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={onToggleAudio}
          aria-label={audioEnabled ? '关闭环境声景' : '开启环境声景'}
          title={audioEnabled ? '静音' : '环境音'}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-colors duration-200 hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 sm:h-9 sm:w-9"
          style={{ color: audioEnabled ? palette.accent : palette.ink }}
        >
          {audioEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>
      </div>
    </header>
  )
}
