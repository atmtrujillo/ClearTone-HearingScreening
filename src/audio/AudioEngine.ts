import type { Ear } from '../types/audiology'

export const MAX_SAFE_LINEAR_GAIN = 0.25 // Hard ceiling (~ -12 dBFS)
export const MAX_SAFE_DBFS = -12
export const MIN_DBFS = -85
export const RAMP_DURATION_SEC = 0.028 // 28 ms click-free attack/release ramp

/**
 * Mild equal-loudness / RETSPL-inspired frequency offset (in dB relative to 1000 Hz)
 * so consumer headphones present low frequencies (250/500 Hz) at perceptually
 * balanced relative levels compared to the 1000 Hz calibration anchor.
 */
const FREQ_CALIBRATION_OFFSET_DB: Record<number, number> = {
  250: 8,
  500: 4,
  1000: 0,
  2000: -1,
  4000: -1,
  6000: 2,
  8000: 4,
  10000: 6,
  12000: 8,
  14000: 10,
  16000: 12,
}

export function dbHlToSafeLinearGain(
  frequencyHz: number,
  targetDbHl: number,
  referenceDbfs: number,
  maxLinearGain: number = MAX_SAFE_LINEAR_GAIN,
): number {
  const freqOffset = FREQ_CALIBRATION_OFFSET_DB[frequencyHz] ?? 0
  // Calibration anchor (referenceDbfs) represents estimated 10 dB HL at 1000 Hz
  const rawDbfs = referenceDbfs + (targetDbHl - 10) + freqOffset
  const clampedDbfs = Math.max(MIN_DBFS, Math.min(MAX_SAFE_DBFS, rawDbfs))
  const linear = Math.pow(10, clampedDbfs / 20)
  return Math.max(0, Math.min(maxLinearGain, linear))
}

interface ActiveVoice {
  osc: OscillatorNode
  envGain: GainNode
  panner: StereoPannerNode
}

export class AudioEngine {
  private ctx: AudioContext | null = null
  private compressor: DynamicsCompressorNode | null = null
  private masterGain: GainNode | null = null
  private activeVoices = new Set<ActiveVoice>()
  private calibrationTimer: number | null = null
  private calibrationDbfs = -48
  private isCalibrationPulsing = false
  private readonly createContext?: () => AudioContext

  constructor(createContext?: () => AudioContext) {
    this.createContext = createContext
  }

  /**
   * Lazily initializes and resumes AudioContext strictly on a user gesture.
   */
  public async ensureUnlocked(): Promise<AudioContext> {
    if (!this.ctx) {
      const AudioCtxCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext
      this.ctx = this.createContext ? this.createContext() : new AudioCtxCtor()

      // Safety Limiter + Master Gain Chain
      const compressor = this.ctx.createDynamicsCompressor()
      compressor.threshold.setValueAtTime(-12, this.ctx.currentTime)
      compressor.knee.setValueAtTime(6, this.ctx.currentTime)
      compressor.ratio.setValueAtTime(20, this.ctx.currentTime)
      compressor.attack.setValueAtTime(0.003, this.ctx.currentTime)
      compressor.release.setValueAtTime(0.1, this.ctx.currentTime)

      const master = this.ctx.createGain()
      master.gain.setValueAtTime(1.0, this.ctx.currentTime)

      compressor.connect(master)
      master.connect(this.ctx.destination)

      this.compressor = compressor
      this.masterGain = master
    }

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume()
    }

    return this.ctx
  }

  /**
   * Plays a pure sine tone burst with strict 28 ms linear attack/release ramps
   * (setValueAtTime + linearRampToValueAtTime) to guarantee zero audible clicks.
   */
  public async playPureTone(options: {
    frequencyHz: number
    ear: Ear | 'both'
    linearGain: number
    durationSec?: number
    startOffsetSec?: number
  }): Promise<void> {
    const ctx = await this.ensureUnlocked()
    if (!this.compressor) return

    const durationSec = Math.max(0.15, options.durationSec ?? 0.9)
    const startTime = ctx.currentTime + (options.startOffsetSec ?? 0.02)
    const endTime = startTime + durationSec
    const safeGain = Math.max(
      0,
      Math.min(MAX_SAFE_LINEAR_GAIN, options.linearGain),
    )

    const osc = ctx.createOscillator()
    const envGain = ctx.createGain()
    const panner = ctx.createStereoPanner()

    osc.type = 'sine'
    osc.frequency.setValueAtTime(options.frequencyHz, startTime)

    const panValue = options.ear === 'left' ? -1 : options.ear === 'right' ? 1 : 0
    panner.pan.setValueAtTime(panValue, startTime)

    // Click-free envelope: anchor 0 -> ramp up -> hold -> ramp down to 0
    const ramp = Math.min(RAMP_DURATION_SEC, durationSec / 3)
    envGain.gain.cancelScheduledValues(startTime)
    envGain.gain.setValueAtTime(0, startTime)
    envGain.gain.linearRampToValueAtTime(safeGain, startTime + ramp)
    envGain.gain.setValueAtTime(safeGain, endTime - ramp)
    envGain.gain.linearRampToValueAtTime(0, endTime)

    osc.connect(envGain)
    envGain.connect(panner)
    panner.connect(this.compressor)

    const voice: ActiveVoice = { osc, envGain, panner }
    this.activeVoices.add(voice)

    osc.onended = () => {
      this.activeVoices.delete(voice)
      try {
        osc.disconnect()
        envGain.disconnect()
        panner.disconnect()
      } catch {
        // Ignore already disconnected nodes
      }
    }

    osc.start(startTime)
    osc.stop(endTime + 0.015)
  }

  /**
   * Plays a calibrated test tone at the requested estimated dB HL level.
   */
  public async playCalibratedTone(options: {
    frequencyHz: number
    ear: Ear | 'both'
    dbHl: number
    referenceDbfs: number
    durationSec?: number
  }): Promise<void> {
    const linearGain = dbHlToSafeLinearGain(
      options.frequencyHz,
      options.dbHl,
      options.referenceDbfs,
    )
    await this.playPureTone({
      frequencyHz: options.frequencyHz,
      ear: options.ear,
      linearGain,
      durationSec: options.durationSec ?? 0.9,
    })
  }

  /**
   * Plays a gentle extended high-frequency tone (10–16 kHz) with an extra-conservative
   * gain cap so high frequencies remain safe and comfortable.
   */
  public async playHighFrequencyTone(options: {
    frequencyHz: number
    ear: Ear | 'both'
    referenceDbfs: number
    durationSec?: number
  }): Promise<void> {
    // Present at a comfortable reference level (~32 dB above baseline, hard-capped at 0.14)
    const linearGain = dbHlToSafeLinearGain(
      options.frequencyHz,
      42,
      options.referenceDbfs,
      0.14,
    )
    await this.playPureTone({
      frequencyHz: options.frequencyHz,
      ear: options.ear,
      linearGain,
      durationSec: options.durationSec ?? 1.0,
    })
  }

  /**
   * Plays a warm, melodic 3-note chime hard-panned Left (-1) or Right (+1)
   * for stereo isolation verification.
   */
  public async playStereoChime(ear: Ear): Promise<void> {
    this.stopAll()
    await this.ensureUnlocked()

    const notes =
      ear === 'left'
        ? [440, 554.37, 659.25] // A major gentle chime
        : [523.25, 659.25, 783.99] // C major gentle chime

    for (let i = 0; i < notes.length; i++) {
      void this.playPureTone({
        frequencyHz: notes[i],
        ear,
        linearGain: 0.06,
        durationSec: 0.28,
        startOffsetSec: 0.02 + i * 0.24,
      })
    }
  }

  /**
   * Starts a soft pulsed 1,000 Hz binaural reference tone for Step 5 calibration.
   */
  public async startCalibrationPulse(referenceDbfs: number): Promise<void> {
    this.calibrationDbfs = referenceDbfs
    await this.ensureUnlocked()
    if (this.isCalibrationPulsing) return

    this.isCalibrationPulsing = true
    const emitPulse = () => {
      if (!this.isCalibrationPulsing) return
      const clampedDbfs = Math.max(
        MIN_DBFS,
        Math.min(MAX_SAFE_DBFS, this.calibrationDbfs),
      )
      const gain = Math.min(MAX_SAFE_LINEAR_GAIN, Math.pow(10, clampedDbfs / 20))
      void this.playPureTone({
        frequencyHz: 1000,
        ear: 'both',
        linearGain: gain,
        durationSec: 0.55,
      })
    }

    emitPulse()
    this.calibrationTimer = window.setInterval(emitPulse, 1050)
  }

  public updateCalibrationDbfs(referenceDbfs: number): void {
    this.calibrationDbfs = referenceDbfs
  }

  public stopCalibrationPulse(): void {
    this.isCalibrationPulsing = false
    if (this.calibrationTimer !== null) {
      window.clearInterval(this.calibrationTimer)
      this.calibrationTimer = null
    }
    this.stopAll()
  }

  /**
   * Smoothly fades out and disconnects all active tones (click-free emergency stop/mute).
   */
  public stopAll(): void {
    if (this.calibrationTimer !== null) {
      window.clearInterval(this.calibrationTimer)
      this.calibrationTimer = null
      this.isCalibrationPulsing = false
    }

    if (!this.ctx) return
    const now = this.ctx.currentTime

    for (const voice of this.activeVoices) {
      try {
        const currentVal = voice.envGain.gain.value
        voice.envGain.gain.cancelScheduledValues(now)
        voice.envGain.gain.setValueAtTime(currentVal, now)
        voice.envGain.gain.linearRampToValueAtTime(0, now + 0.025)
        voice.osc.stop(now + 0.03)
      } catch {
        // Ignore already-stopped oscillator
      }
    }
    this.activeVoices.clear()
  }

  public async dispose(): Promise<void> {
    this.stopAll()
    if (this.masterGain) {
      try {
        this.masterGain.disconnect()
      } catch {
        // Ignore disconnect errors
      }
      this.masterGain = null
    }
    if (this.ctx) {
      try {
        await this.ctx.close()
      } catch {
        // Ignore close errors
      }
      this.ctx = null
      this.compressor = null
    }
  }
}

export const sharedAudioEngine = new AudioEngine()
