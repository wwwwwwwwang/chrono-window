/**
 * 四季标识类型
 */
export type SeasonId = 'spring' | 'summer' | 'autumn' | 'winter'

/**
 * 昼夜光影模式
 */
export type TimeOfDay = 'day' | 'night'

/**
 * 二十四节气元数据
 */
export interface SolarTermInfo {
  /** 节气名称，如“大雪” */
  name: string
  /** 所属季节 */
  season: SeasonId
  /** 公历近似月份（1-12） */
  month: number
  /** 公历近似日（1-31） */
  day: number
  /** 三候/物候短注 */
  phenology: string
  /** 应景短诗或意象句 */
  verse: string
}

/**
 * 季节视觉与交互策略配置
 */
export interface SeasonTheme {
  id: SeasonId
  /** 中文季名 */
  label: string
  /** 雅称 */
  alias: string
  /** 默认代表日期（用于快速切换季节时定位到该季代表节气） */
  representativeDayOfYear: number
  /** 交互引导文案 */
  interactionHint: {
    day: string
    night: string
  }
  /** 特殊动作按钮文案 */
  actionLabel: string
  /** 色彩令牌（区分昼夜两套氛围） */
  palette: {
    day: SeasonPalette
    night: SeasonPalette
  }
}

export interface SeasonPalette {
  /** 背景主渐变起止色 */
  skyTop: string
  skyBottom: string
  /** 远山/景深装饰层颜色 */
  horizon: string
  /** 主文字颜色 */
  ink: string
  /** 次要文字颜色 */
  mutedInk: string
  /** 主题强调色 */
  accent: string
  /** 浮层表面底色（半透明） */
  glassBg: string
  /** 浮层描边色 */
  glassBorder: string
  /** 粒子颜色集合 */
  particles: string[]
}
