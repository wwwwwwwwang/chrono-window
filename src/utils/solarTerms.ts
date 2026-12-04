import type { SeasonId, SolarTermInfo, TimeOfDay } from '../types/season'

/**
 * 二十四节气表（按公历年内先后顺序排列，便于日期映射）
 * 公历日期按平年近似交节日期计算，精度足够日常氛围展示
 */
export const SOLAR_TERMS: SolarTermInfo[] = [
  { name: '小寒', season: 'winter', month: 1, day: 5, phenology: '雁北乡 · 鹊始巢', verse: '寒夜客来茶当酒，竹炉汤沸火初红' },
  { name: '大寒', season: 'winter', month: 1, day: 20, phenology: '鸡乳 · 征鸟厉疾', verse: '旧雪未消新雪至，围炉静待春风归' },
  { name: '立春', season: 'spring', month: 2, day: 4, phenology: '东风解冻 · 蛰虫始振', verse: '律回岁晚冰霜少，春到人间草木知' },
  { name: '雨水', season: 'spring', month: 2, day: 19, phenology: '獭祭鱼 · 草木萌动', verse: '好雨知时节，随风潜入夜' },
  { name: '惊蛰', season: 'spring', month: 3, day: 6, phenology: '桃始华 · 仓庚鸣', verse: '微雨众卉新，一雷惊蛰始' },
  { name: '春分', season: 'spring', month: 3, day: 21, phenology: '玄鸟至 · 雷乃发声', verse: '风有约，花不误，年年岁岁不相负' },
  { name: '清明', season: 'spring', month: 4, day: 5, phenology: '桐始华 · 虹始见', verse: '梨花风起正清明，游子寻春半出城' },
  { name: '谷雨', season: 'spring', month: 4, day: 20, phenology: '萍始生 · 戴胜降于桑', verse: '诗写梅花月，茶煎谷雨春' },
  { name: '立夏', season: 'summer', month: 5, day: 5, phenology: '蝼蝈鸣 · 蚯蚓出', verse: '绿树阴浓夏日长，楼台倒影入池塘' },
  { name: '小满', season: 'summer', month: 5, day: 21, phenology: '苦菜秀 · 靡草死', verse: '小满未满，万物盈而待长' },
  { name: '芒种', season: 'summer', month: 6, day: 6, phenology: '螳螂生 · 鵙始鸣', verse: '时雨及芒种，四野皆插秧' },
  { name: '夏至', season: 'summer', month: 6, day: 21, phenology: '鹿角解 · 蝉始鸣', verse: '昼晷已云极，宵漏自此长' },
  { name: '小暑', season: 'summer', month: 7, day: 7, phenology: '温风至 · 蟋蟀居壁', verse: '倏忽温风至，因循小暑来' },
  { name: '大暑', season: 'summer', month: 7, day: 23, phenology: '腐草为萤 · 土润溽暑', verse: '轻罗小扇扑流萤，夜色凉如水' },
  { name: '立秋', season: 'autumn', month: 8, day: 7, phenology: '凉风至 · 白露降', verse: '一叶落而知天下秋' },
  { name: '处暑', season: 'autumn', month: 8, day: 23, phenology: '鹰乃祭鸟 · 天地始肃', verse: '离离暑云散，袅袅凉风起' },
  { name: '白露', season: 'autumn', month: 9, day: 7, phenology: '鸿雁来 · 玄鸟归', verse: '蒹葭苍苍，白露为霜' },
  { name: '秋分', season: 'autumn', month: 9, day: 23, phenology: '雷始收声 · 蛰虫坯户', verse: '金风玉露一相逢，便胜却人间无数' },
  { name: '寒露', season: 'autumn', month: 10, day: 8, phenology: '鸿雁来宾 · 雀入大水为蛤', verse: '空山新雨后，天气晚来秋' },
  { name: '霜降', season: 'autumn', month: 10, day: 23, phenology: '豺乃祭兽 · 草木黄落', verse: '霜叶红于二月花' },
  { name: '立冬', season: 'winter', month: 11, day: 7, phenology: '水始冰 · 地始冻', verse: '冻笔新诗懒写，寒炉美酒时温' },
  { name: '小雪', season: 'winter', month: 11, day: 22, phenology: '虹藏不见 · 闭塞而成冬', verse: '晚来天欲雪，能饮一杯无' },
  { name: '大雪', season: 'winter', month: 12, day: 7, phenology: '鹖鴠不鸣 · 虎始交', verse: '千山鸟飞绝，万径人踪灭' },
  { name: '冬至', season: 'winter', month: 12, day: 22, phenology: '蚯蚓结 · 麋角解', verse: '天时人事日相催，冬至阳生春又来' },
]

/**
 * 判断某年是否为闰年
 */
export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}

/**
 * 获取一年总天数
 */
export function getDaysInYear(year: number): number {
  return isLeapYear(year) ? 366 : 365
}

/**
 * 将 Date 转为年内第几天（1 - 366）
 */
export function getDayOfYear(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 1)
  const current = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  return Math.floor((current.getTime() - start.getTime()) / 86400000) + 1
}

/**
 * 将年内第几天（1 - 366）还原为指定年份的 Date 对象
 */
export function dateFromDayOfYear(year: number, dayOfYear: number): Date {
  const clamped = Math.max(1, Math.min(getDaysInYear(year), Math.round(dayOfYear)))
  return new Date(year, 0, clamped)
}

/**
 * 根据日期计算当前或最临近的节气、季节与交节提示
 */
export function resolveDateContext(date: Date): {
  season: SeasonId
  solarTerm: SolarTermInfo
  nextSolarTerm: SolarTermInfo
  daysUntilNext: number
  termBadge: string
} {
  const year = date.getFullYear()
  const targetDay = getDayOfYear(date)

  // 计算每个节气在当前年份中的 dayOfYear
  const withDayIndex = SOLAR_TERMS.map((term) => ({
    term,
    doy: getDayOfYear(new Date(year, term.month - 1, term.day)),
  }))

  // 找出最近已进入的节气
  let currentEntry = withDayIndex[withDayIndex.length - 1]
  let nextEntry = withDayIndex[0]
  let daysUntilNext = getDaysInYear(year) - targetDay + nextEntry.doy

  for (let i = 0; i < withDayIndex.length; i++) {
    if (targetDay >= withDayIndex[i].doy) {
      currentEntry = withDayIndex[i]
      if (i + 1 < withDayIndex.length) {
        nextEntry = withDayIndex[i + 1]
        daysUntilNext = nextEntry.doy - targetDay
      } else {
        nextEntry = withDayIndex[0]
        daysUntilNext = getDaysInYear(year) - targetDay + nextEntry.doy
      }
    } else {
      // 若早于小寒（1月1日-1月4日），当前节气沿用冬至，下一个是小寒
      if (i === 0) {
        currentEntry = withDayIndex[withDayIndex.length - 1]
        nextEntry = withDayIndex[0]
        daysUntilNext = nextEntry.doy - targetDay
      }
      break
    }
  }

  let termBadge = currentEntry.term.name
  if (daysUntilNext === 0) {
    termBadge = `今日 · ${nextEntry.term.name}`
  } else if (daysUntilNext <= 3) {
    termBadge = `${currentEntry.term.name} · 临近${nextEntry.term.name}`
  }

  return {
    season: currentEntry.term.season,
    solarTerm: currentEntry.term,
    nextSolarTerm: nextEntry.term,
    daysUntilNext,
    termBadge,
  }
}

/**
 * 根据本地小时判断默认昼夜（6:00 - 17:59 为昼，其余为夜）
 */
export function resolveDefaultTimeOfDay(date: Date): TimeOfDay {
  const hour = date.getHours()
  return hour >= 6 && hour < 18 ? 'day' : 'night'
}

/**
 * 格式化中文日期展示
 */
export function formatDateLabel(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}.${m}.${d}`
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

/**
 * 根据连续年内天数（支持小数）计算平滑四季权重，用于滚动驱动动画的无缝交叉演变
 */
export function computeSmoothSeasonWeights(dayOfYear: number): Record<SeasonId, number> {
  // 交节过渡中心：立春(~35)、立夏(~125)、立秋(~219)、立冬(~311)，各取 ±10 天过渡窗
  const toSpring = smoothstep(25, 45, dayOfYear)
  const toSummer = smoothstep(115, 135, dayOfYear)
  const toAutumn = smoothstep(209, 229, dayOfYear)
  const toWinter = smoothstep(301, 321, dayOfYear)

  const spring = Math.max(0, toSpring - toSummer)
  const summer = Math.max(0, toSummer - toAutumn)
  const autumn = Math.max(0, toAutumn - toWinter)
  const winter = Math.max(0, 1 - toSpring + toWinter)

  const sum = spring + summer + autumn + winter || 1
  return {
    spring: spring / sum,
    summer: summer / sum,
    autumn: autumn / sum,
    winter: winter / sum,
  }
}
