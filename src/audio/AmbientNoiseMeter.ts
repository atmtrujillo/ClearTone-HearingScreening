import type { AmbientNoiseStatus } from '../types/audiology'

export interface AmbientNoiseReading {
  rms: number
  dbfs: number
  estimatedDbA: number
  status: Exclude<AmbientNoiseStatus, 'skipped'>
}

export function classifyAmbientDbA(
  estimatedDbA: number,
): Exclude<AmbientNoiseStatus, 'skipped'> {
  if (estimatedDbA < 42) return 'quiet'
  if (estimatedDbA <= 55) return 'moderate'
  return 'loud'
}

/**
 * Estimates relative room noise using Web Audio AnalyserNode time-domain RMS.
 * Disables browser AGC and noise suppression so room ambience is measured faithfully.
 */
export class AmbientNoiseMeter {
  private ctx: AudioContext | null = null
  private stream: MediaStream | null = null
  private source: MediaStreamAudioSourceNode | null = null
  private analyser: AnalyserNode | null = null
  private rafId: number | null = null
  private smoothedDbA = 35

  public async start(
    onReading: (reading: AmbientNoiseReading) => void,
  ): Promise<void> {
    this.stop()

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Microphone access is not supported in this browser.')
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
      video: false,
    })

    const AudioCtxCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext

    const ctx = new AudioCtxCtor()
    if (ctx.state === 'suspended') {
      await ctx.resume()
    }

    const source = ctx.createMediaStreamSource(stream)
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 2048
    analyser.smoothingTimeConstant = 0.8

    source.connect(analyser)

    this.stream = stream
    this.ctx = ctx
    this.source = source
    this.analyser = analyser

    const buffer = new Float32Array(analyser.fftSize)

    const sampleLoop = () => {
      if (!this.analyser) return
      this.analyser.getFloatTimeDomainData(buffer)

      let sumSquares = 0
      for (let i = 0; i < buffer.length; i++) {
        const s = buffer[i]
        sumSquares += s * s
      }
      const rms = Math.sqrt(sumSquares / buffer.length)
      const dbfs = 20 * Math.log10(Math.max(rms, 1e-6))

      // Conservative consumer microphone mapping: -60 dBFS ~ 32 dBA quiet room
      const rawEstimatedDbA = Math.max(25, Math.min(90, dbfs + 92))
      this.smoothedDbA = this.smoothedDbA * 0.85 + rawEstimatedDbA * 0.15
      const roundedDbA = Math.round(this.smoothedDbA)

      onReading({
        rms,
        dbfs: Math.round(dbfs * 10) / 10,
        estimatedDbA: roundedDbA,
        status: classifyAmbientDbA(roundedDbA),
      })

      this.rafId = window.requestAnimationFrame(sampleLoop)
    }

    this.rafId = window.requestAnimationFrame(sampleLoop)
  }

  public stop(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
    if (this.source) {
      try {
        this.source.disconnect()
      } catch {
        // ignore
      }
      this.source = null
    }
    this.analyser = null

    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        track.stop()
      }
      this.stream = null
    }

    if (this.ctx) {
      void this.ctx.close().catch(() => {})
      this.ctx = null
    }
  }
}
