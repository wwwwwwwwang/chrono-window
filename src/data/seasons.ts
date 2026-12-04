import type { SeasonId, SeasonTheme } from '../types/season'

/**
 * 四季视觉与物理交互策略表
 * 每个季节拥有独立的中式意象色板与触控引导文案
 */
export const SEASON_THEMES: Record<SeasonId, SeasonTheme> = {
  spring: {
    id: 'spring',
    label: '春',
    alias: '青阳 · 花朝',
    representativeDayOfYear: 80, // 春分前后
    interactionHint: {
      day: '轻抚树梢抖落花雨，轻点水面荡开涟漪',
      night: '夜风拂动花枝，轻点池面泛起星影波纹',
    },
    actionLabel: '唤起一阵春风',
    palette: {
      day: {
        skyTop: '#DCECE4',
        skyBottom: '#F5EFE9',
        horizon: '#B9D4C5',
        ink: '#1E2E26',
        mutedInk: '#526B5E',
        accent: '#D96B84',
        glassBg: 'rgba(255, 252, 248, 0.58)',
        glassBorder: 'rgba(30, 46, 38, 0.12)',
        particles: ['#F4A8B8', '#F8C7D2', '#E57C96', '#9CC6AA'],
      },
      night: {
        skyTop: '#132421',
        skyBottom: '#233634',
        horizon: '#1B2D2A',
        ink: '#E7F1EC',
        mutedInk: '#9CB8AC',
        accent: '#F29CB0',
        glassBg: 'rgba(19, 36, 33, 0.58)',
        glassBorder: 'rgba(231, 241, 236, 0.14)',
        particles: ['#F4B3C2', '#E58A9E', '#B9DEC9', '#FBE2E8'],
      },
    },
  },
  summer: {
    id: 'summer',
    label: '夏',
    alias: '朱明 · 槐序',
    representativeDayOfYear: 172, // 夏至前后
    interactionHint: {
      day: '轻点水面听雨落荷塘，滑动拨开林间日光',
      night: '指尖停留或轻划，萤火虫会循光飞来',
    },
    actionLabel: '落一场骤雨',
    palette: {
      day: {
        skyTop: '#CBE6E4',
        skyBottom: '#EDF5ED',
        horizon: '#8EC1BA',
        ink: '#122B2D',
        mutedInk: '#436A6C',
        accent: '#1F8A70',
        glassBg: 'rgba(244, 251, 249, 0.58)',
        glassBorder: 'rgba(18, 43, 45, 0.12)',
        particles: ['#FFFFFF', '#A9DDD6', '#69C2B0', '#D7F2E3'],
      },
      night: {
        skyTop: '#07141C',
        skyBottom: '#102A33',
        horizon: '#0B1E26',
        ink: '#E3F3EE',
        mutedInk: '#8BB2AC',
        accent: '#C9F27B',
        glassBg: 'rgba(7, 20, 28, 0.62)',
        glassBorder: 'rgba(201, 242, 123, 0.2)',
        particles: ['#C9F27B', '#E7FFAC', '#88E89E', '#F8FFD0'],
      },
    },
  },
  autumn: {
    id: 'autumn',
    label: '秋',
    alias: '素商 · 霜林',
    representativeDayOfYear: 266, // 秋分前后
    interactionHint: {
      day: '轻抚树梢摇落红叶，感受秋风掠过枝头',
      night: '晚风吹动枫枝摇曳，轻点泛起月色微澜',
    },
    actionLabel: '起一阵秋风',
    palette: {
      day: {
        skyTop: '#F3D6B6',
        skyBottom: '#FBF1E3',
        horizon: '#DDA473',
        ink: '#352016',
        mutedInk: '#78523E',
        accent: '#C9522B',
        glassBg: 'rgba(255, 248, 238, 0.62)',
        glassBorder: 'rgba(53, 32, 22, 0.12)',
        particles: ['#D95B34', '#E59D35', '#C23D2B', '#F0C05A'],
      },
      night: {
        skyTop: '#1A1110',
        skyBottom: '#331F19',
        horizon: '#241612',
        ink: '#F7E9D7',
        mutedInk: '#C4A189',
        accent: '#ED8745',
        glassBg: 'rgba(26, 17, 16, 0.62)',
        glassBorder: 'rgba(247, 233, 215, 0.15)',
        particles: ['#EA793A', '#F0B654', '#C4452B', '#D98E4B'],
      },
    },
  },
  winter: {
    id: 'winter',
    label: '冬',
    alias: '玄英 · 瑞雪',
    representativeDayOfYear: 342, // 大雪前后
    interactionHint: {
      day: '擦拭窗霜显露雪枝暖灯，轻点树梢震落积雪',
      night: '轻拭冰窗赏雪枝暖灯，轻拍树冠惊落霜雪',
    },
    actionLabel: '摇落一阵瑞雪',
    palette: {
      day: {
        skyTop: '#C5D5E4',
        skyBottom: '#EBF1F6',
        horizon: '#9AB2C9',
        ink: '#182635',
        mutedInk: '#4E6378',
        accent: '#D48A3B',
        glassBg: 'rgba(245, 250, 255, 0.6)',
        glassBorder: 'rgba(24, 38, 53, 0.12)',
        particles: ['#FFFFFF', '#E2EFFA', '#CFE2F3', '#F7FBFF'],
      },
      night: {
        skyTop: '#0B1320',
        skyBottom: '#182538',
        horizon: '#111C2D',
        ink: '#E2ECF7',
        mutedInk: '#8FA7C2',
        accent: '#F2B366',
        glassBg: 'rgba(11, 19, 32, 0.62)',
        glassBorder: 'rgba(226, 236, 247, 0.15)',
        particles: ['#FFFFFF', '#D8E8F8', '#B8D4EE', '#F3F8FF'],
      },
    },
  },
}

export const SEASON_ORDER: SeasonId[] = ['spring', 'summer', 'autumn', 'winter']
