import type { SeasonId } from '../types/season'

/**
 * 基于浏览器原生 Web Audio API 的纯代码四季白噪音合成器
 * 无需外部音频资源，通过滤波粉红噪声与谐波微鸣模拟不同季节声景
 */
class AmbientAudioSynth {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private noiseSource: AudioBufferSourceNode | null = null
  private filterNode: BiquadFilterNode | null = null
  private lfoOsc: OscillatorNode | null = null
  private lfoGain: GainNode | null = null
  private crackleTimer: number | null = null
  private isPlaying = false
  private currentSeason: SeasonId = 'winter'

  /**
   * 创建循环粉红噪声缓冲区（2秒）
   */
  private createPinkNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const bufferSize = ctx.sampleRate * 2
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const output = buffer.getChannelData(0)
    let b0 = 0
    let b1 = 0
    let b2 = 0
    let b3 = 0
    let b4 = 0
    let b5 = 0
    let b6 = 0

    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1
      b0 = 0.99886 * b0 + white * 0.0555179
      b1 = 0.99332 * b1 + white * 0.0750759
      b2 = 0.969 * b2 + white * 0.153852
      b3 = 0.8665 * b3 + white * 0.3104856
      b4 = 0.55 * b4 + white * 0.5329522
      b5 = -0.7616 * b5 - white * 0.016898
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04
      b6 = white * 0.115926
    }
    return buffer
  }

  /**
   * 播放单次轻柔正弦泛音（春季风铃或冬季壁炉微响）
   */
  private triggerSubtleAccent() {
    if (!this.ctx || !this.masterGain || !this.isPlaying) return
    const now = this.ctx.currentTime

    if (this.currentSeason === 'spring') {
      // 清透风铃五声音阶泛音
      const pentatonic = [523.25, 587.33, 659.25, 783.99, 880]
      const freq = pentatonic[Math.floor(Math.random() * pentatonic.length)]
      const osc = this.ctx.createOscillator()
      const gain = this.ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now)
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(0.035, now + 0.06)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4)
      osc.connect(gain)
      gain.connect(this.masterGain)
      osc.start(now)
      osc.stop(now + 2.5)
    } else if (this.currentSeason === 'winter') {
      // 模拟壁炉炭火轻微噼啪声
      const osc = this.ctx.createOscillator()
      const gain = this.ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(120 + Math.random() * 240, now)
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(0.045, now + 0.006)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055)
      osc.connect(gain)
      gain.connect(this.masterGain)
      osc.start(now)
      osc.stop(now + 0.06)
    }
  }

  private scheduleAccentLoop() {
    if (this.crackleTimer !== null) {
      window.clearTimeout(this.crackleTimer)
      this.crackleTimer = null
    }
    if (!this.isPlaying) return

    const delay =
      this.currentSeason === 'winter'
        ? 450 + Math.random() * 1400
        : this.currentSeason === 'spring'
          ? 2400 + Math.random() * 3200
          : 4000

    this.crackleTimer = window.setTimeout(() => {
      this.triggerSubtleAccent()
      this.scheduleAccentLoop()
    }, delay)
  }

  /**
   * 按季节调整滤波频率与风速起伏
   */
  private applySeasonProfile(season: SeasonId) {
    if (!this.ctx || !this.filterNode || !this.lfoOsc || !this.lfoGain) return
    const now = this.ctx.currentTime

    const profiles: Record<SeasonId, { freq: number; q: number; lfoRate: number; lfoDepth: number }> = {
      spring: { freq: 520, q: 1.2, lfoRate: 0.16, lfoDepth: 180 },
      summer: { freq: 880, q: 0.7, lfoRate: 0.25, lfoDepth: 220 },
      autumn: { freq: 640, q: 1.8, lfoRate: 0.22, lfoDepth: 280 },
      winter: { freq: 340, q: 0.9, lfoRate: 0.1, lfoDepth: 90 },
    }

    const p = profiles[season]
    this.filterNode.type = 'lowpass'
    this.filterNode.frequency.setTargetAtTime(p.freq, now, 0.6)
    this.filterNode.Q.setTargetAtTime(p.q, now, 0.6)
    this.lfoOsc.frequency.setTargetAtTime(p.lfoRate, now, 0.6)
    this.lfoGain.gain.setTargetAtTime(p.lfoDepth, now, 0.6)
  }

  public start(season: SeasonId) {
    this.currentSeason = season
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      this.ctx = new AudioCtx()
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }

    if (this.isPlaying) {
      this.applySeasonProfile(season)
      return
    }

    const now = this.ctx.currentTime
    this.masterGain = this.ctx.createGain()
    this.masterGain.gain.setValueAtTime(0.0001, now)
    this.masterGain.gain.exponentialRampToValueAtTime(0.45, now + 0.9)
    this.masterGain.connect(this.ctx.destination)

    this.filterNode = this.ctx.createBiquadFilter()
    this.filterNode.connect(this.masterGain)

    this.noiseSource = this.ctx.createBufferSource()
    this.noiseSource.buffer = this.createPinkNoiseBuffer(this.ctx)
    this.noiseSource.loop = true
    this.noiseSource.connect(this.filterNode)

    // 低频振荡器模拟自然风声呼吸起伏
    this.lfoOsc = this.ctx.createOscillator()
    this.lfoGain = this.ctx.createGain()
    this.lfoOsc.type = 'sine'
    this.lfoOsc.connect(this.lfoGain)
    this.lfoGain.connect(this.filterNode.frequency)

    this.applySeasonProfile(season)
    this.noiseSource.start(now)
    this.lfoOsc.start(now)
    this.isPlaying = true
    this.scheduleAccentLoop()
  }

  public setSeason(season: SeasonId) {
    this.currentSeason = season
    if (this.isPlaying) {
      this.applySeasonProfile(season)
      this.scheduleAccentLoop()
    }
  }

  /**
   * 轻点树冠摇落花雪时触发一声极轻的枝叶/风铃泛音（仅在开启环境音时播放）
   */
  public playTreeRustle() {
    if (!this.ctx || !this.masterGain || !this.isPlaying) return
    const now = this.ctx.currentTime
    const notes =
      this.currentSeason === 'winter'
        ? [392.0, 440.0, 523.25]
        : this.currentSeason === 'autumn'
          ? [329.63, 392.0, 493.88]
          : [523.25, 659.25, 783.99]
    const freq = notes[Math.floor(Math.random() * notes.length)]

    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, now)
    osc.frequency.exponentialRampToValueAtTime(freq * 1.01, now + 0.35)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.045, now + 0.025)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9)
    osc.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.95)
  }

  /**
   * 轻点水面泛起涟漪时播放轻柔水滴清音（仅在开启环境音时播放）
   */
  public playWaterDrop() {
    if (!this.ctx || !this.masterGain || !this.isPlaying) return
    const now = this.ctx.currentTime
    const base = 580 + Math.random() * 240

    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(base, now)
    osc.frequency.exponentialRampToValueAtTime(base * 1.45, now + 0.12)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.04, now + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28)
    osc.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.3)
  }

  public stop() {
    if (!this.ctx || !this.isPlaying) return
    const now = this.ctx.currentTime
    if (this.crackleTimer !== null) {
      window.clearTimeout(this.crackleTimer)
      this.crackleTimer = null
    }
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.15)
    }
    const sourceToStop = this.noiseSource
    const lfoToStop = this.lfoOsc
    window.setTimeout(() => {
      try {
        sourceToStop?.stop()
        lfoToStop?.stop()
      } catch {
        // 忽略已停止节点的异常
      }
    }, 320)

    this.noiseSource = null
    this.lfoOsc = null
    this.isPlaying = false
  }
}

export const ambientSynth = new AmbientAudioSynth()
