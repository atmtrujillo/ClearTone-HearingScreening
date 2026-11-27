import { describe, expect, it } from 'vitest'
import {
  analyzeClinicalInsights,
  detect4kHzNotch,
  detectAsymmetry,
  detectHighFreqRollOff,
  getTestConfidenceBadge,
} from '../insights'
import type { EarThresholds, TestSession } from '../../types/audiology'

const normalEar: EarThresholds = {
  250: 10,
  500: 10,
  1000: 10,
  2000: 10,
  4000: 15,
  6000: 15,
  8000: 15,
}

describe('Clinical insights & test-condition analysis', () => {
  it('detects left/right asymmetry only when >= 15 dB at 2+ adjacent frequencies', () => {
    const singleDiffEar: EarThresholds = { ...normalEar, 4000: 35 }
    expect(detectAsymmetry(normalEar, singleDiffEar).detected).toBe(false)

    const adjacentDiffEar: EarThresholds = { ...normalEar, 2000: 30, 4000: 35 }
    const result = detectAsymmetry(normalEar, adjacentDiffEar)
    expect(result.detected).toBe(true)
    expect(result.worseEar).toBe('right')
  })

  it('detects classic 4 kHz noise-induced notch and high-frequency roll-off', () => {
    const notchEar: EarThresholds = {
      250: 10,
      500: 10,
      1000: 10,
      2000: 15,
      4000: 40,
      6000: 25,
      8000: 15,
    }
    expect(detect4kHzNotch(notchEar)).toBe(true)
    expect(detect4kHzNotch(normalEar)).toBe(false)

    const rollOffEar: EarThresholds = {
      250: 10,
      500: 10,
      1000: 15,
      2000: 25,
      4000: 35,
      6000: 45,
      8000: 55,
    }
    expect(detectHighFreqRollOff(rollOffEar)).toBe(true)
    expect(detectHighFreqRollOff(normalEar)).toBe(false)
  })

  it('scores test condition confidence badges accurately', () => {
    const high = getTestConfidenceBadge('over-ear-anc-on', {
      status: 'quiet',
      estimatedDbA: 34,
    })
    expect(high.level).toBe('high')
    expect(high.label).toContain('Over-ear • ANC On')
    expect(high.label).toContain('Quiet room')

    const limited = getTestConfidenceBadge('speakers', {
      status: 'skipped',
      estimatedDbA: null,
    })
    expect(limited.level).toBe('limited')
  })

  it('produces actionable insights list from a session', () => {
    const session: TestSession = {
      id: 'test-1',
      createdAt: new Date().toISOString(),
      profile: { age: 42, sex: 'male' },
      headphoneSetup: 'over-ear-anc-on',
      ambientNoise: { status: 'quiet', estimatedDbA: 35 },
      calibration: { referenceDbfs: -48, confirmed: true },
      thresholds: {
        left: normalEar,
        right: { ...normalEar, 2000: 30, 4000: 45, 6000: 25, 8000: 15 },
      },
      highFrequency: {
        testedFrequencies: [10000, 12000, 14000, 16000],
        detected: { 10000: true, 12000: true, 14000: false, 16000: false },
        highestDetectedHz: 12000,
        mode: 'binaural',
      },
      falseAlarms: { left: 0, right: 0 },
    }

    const insights = analyzeClinicalInsights(session)
    const ids = insights.map((i) => i.id)
    expect(ids).toContain('asymmetry')
    expect(ids).toContain('notch-4k')
  })
})
