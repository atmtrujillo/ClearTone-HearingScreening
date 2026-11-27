import { describe, expect, it, vi } from 'vitest'
import {
  AudioEngine,
  MAX_SAFE_LINEAR_GAIN,
  RAMP_DURATION_SEC,
  dbHlToSafeLinearGain,
} from '../AudioEngine'

function createMockAudioContext() {
  const gainSetCalls: Array<[number, number]> = []
  const gainRampCalls: Array<[number, number]> = []
  const panSetCalls: Array<[number, number]> = []
  const oscStarts: number[] = []
  const oscStops: number[] = []

  const makeParam = (
    setLog?: Array<[number, number]>,
    rampLog?: Array<[number, number]>,
  ) => ({
    value: 0,
    setValueAtTime: vi.fn((v: number, t: number) => setLog?.push([v, t])),
    linearRampToValueAtTime: vi.fn((v: number, t: number) =>
      rampLog?.push([v, t]),
    ),
    cancelScheduledValues: vi.fn(),
  })

  const ctx = {
    currentTime: 1.0,
    state: 'running',
    destination: {},
    resume: vi.fn(async () => {}),
    close: vi.fn(async () => {}),
    createDynamicsCompressor: vi.fn(() => ({
      threshold: makeParam(),
      knee: makeParam(),
      ratio: makeParam(),
      attack: makeParam(),
      release: makeParam(),
      connect: vi.fn(),
    })),
    createGain: vi.fn(() => ({
      gain: makeParam(gainSetCalls, gainRampCalls),
      connect: vi.fn(),
      disconnect: vi.fn(),
    })),
    createStereoPanner: vi.fn(() => ({
      pan: makeParam(panSetCalls),
      connect: vi.fn(),
      disconnect: vi.fn(),
    })),
    createOscillator: vi.fn(() => ({
      type: 'sine',
      frequency: makeParam(),
      connect: vi.fn(),
      disconnect: vi.fn(),
      start: vi.fn((t: number) => oscStarts.push(t)),
      stop: vi.fn((t: number) => oscStops.push(t)),
      onended: null as null | (() => void),
    })),
  }

  return { ctx, gainSetCalls, gainRampCalls, panSetCalls, oscStarts, oscStops }
}

describe('AudioEngine DSP safety & click-free ramping', () => {
  it('hard-clamps linear gain at MAX_SAFE_LINEAR_GAIN even for extreme dB HL inputs', () => {
    const extremeGain = dbHlToSafeLinearGain(1000, 200, -10)
    expect(extremeGain).toBeLessThanOrEqual(MAX_SAFE_LINEAR_GAIN)
    expect(extremeGain).toBeGreaterThan(0)
  })

  it('applies setValueAtTime(0) + linearRampToValueAtTime attack & release ramps on every tone', async () => {
    const mock = createMockAudioContext()
    const engine = new AudioEngine(
      () => mock.ctx as unknown as AudioContext,
    )

    await engine.playPureTone({
      frequencyHz: 1000,
      ear: 'left',
      linearGain: 0.95, // Deliberately unsafe request -> must be clamped
      durationSec: 0.9,
      startOffsetSec: 0.02,
    })

    // First gain creation is masterGain (set to 1.0); envelope gain calls follow
    const envSetCalls = mock.gainSetCalls.slice(1)
    expect(envSetCalls.length).toBe(2)
    // Attack anchor at 0
    expect(envSetCalls[0][0]).toBe(0)
    expect(envSetCalls[0][1]).toBeCloseTo(1.02, 4)

    // Hold anchor at clamped MAX_SAFE_LINEAR_GAIN
    expect(envSetCalls[1][0]).toBe(MAX_SAFE_LINEAR_GAIN)
    expect(envSetCalls[1][1]).toBeCloseTo(1.02 + 0.9 - RAMP_DURATION_SEC, 4)

    // Attack ramp up to clamped gain, release ramp down to 0
    expect(mock.gainRampCalls.length).toBe(2)
    expect(mock.gainRampCalls[0][0]).toBe(MAX_SAFE_LINEAR_GAIN)
    expect(mock.gainRampCalls[0][1]).toBeCloseTo(1.02 + RAMP_DURATION_SEC, 4)
    expect(mock.gainRampCalls[1][0]).toBe(0)
    expect(mock.gainRampCalls[1][1]).toBeCloseTo(1.92, 4)

    // Stereo panning strictly -1 for Left Ear
    expect(mock.panSetCalls[0][0]).toBe(-1)

    // Oscillator stops cleanly after release ramp completes
    expect(mock.oscStops[0]).toBeGreaterThan(1.92)
  })
})
