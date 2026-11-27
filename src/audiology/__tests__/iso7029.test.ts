import { describe, expect, it } from 'vitest'
import {
  ISO_7029_2017_COEFFICIENTS,
  calculatePTA4,
  classifyHearingVerdict,
  getIso7029Curve,
  getIso7029Point,
} from '../iso7029'
import { AUDIOGRAM_FREQUENCIES, type EarThresholds } from '../../types/audiology'

describe('ISO 7029:2017 normative reference calculations', () => {
  it('provides complete coefficients for all 7 tested frequencies (250–8000 Hz) for male and female', () => {
    for (const sex of ['male', 'female'] as const) {
      for (const freq of AUDIOGRAM_FREQUENCIES) {
        const coeff = ISO_7029_2017_COEFFICIENTS[sex][freq]
        expect(coeff).toBeDefined()
        expect(coeff.alphaMd).toBeGreaterThan(0)
        expect(coeff.betaMd).toBeGreaterThan(2)
        expect(coeff.bu).toBeGreaterThan(5)
        expect(coeff.bl).toBeGreaterThan(4)
      }
    }
  })

  it('produces 0 dB median shift at age 18 and gracefully handles under-18 ages', () => {
    const curve18 = getIso7029Curve(18, 'male')
    expect(curve18.ageNote).toBeNull()
    for (const pt of curve18.points) {
      expect(pt.p50).toBe(0)
      expect(pt.p10).toBeLessThan(0)
      expect(pt.p90).toBeGreaterThan(5)
    }

    const curve15 = getIso7029Curve(15, 'female')
    expect(curve15.ageNote).toMatch(/begin at age 18/i)
    for (const pt of curve15.points) {
      expect(pt.p50).toBe(0)
    }
  })

  it('increases median thresholds monotonically with age across 20, 40, 60, and 75', () => {
    const ages = [20, 40, 60, 75]
    for (const sex of ['male', 'female', 'combined'] as const) {
      for (const freq of AUDIOGRAM_FREQUENCIES) {
        const medians = ages.map((age) => getIso7029Point(freq, age, sex).p50)
        for (let i = 1; i < medians.length; i++) {
          expect(medians[i]).toBeGreaterThan(medians[i - 1])
        }
      }
    }
  })

  it('matches expected ISO 7029:2017 age-60 male vs female high-frequency benchmarks', () => {
    const male60_4k = getIso7029Point(4000, 60, 'male')
    const female60_4k = getIso7029Point(4000, 60, 'female')
    const combined60_4k = getIso7029Point(4000, 60, 'combined')

    // Published ISO 7029:2017 values at age 60, 4 kHz: Male ~20.3 dB, Female ~15.3 dB
    expect(male60_4k.p50).toBeCloseTo(20.3, 0)
    expect(female60_4k.p50).toBeCloseTo(15.3, 0)
    expect(male60_4k.p50).toBeGreaterThan(female60_4k.p50)
    expect(combined60_4k.p50).toBe(
      Math.round(((male60_4k.p50 + female60_4k.p50) / 2) * 10) / 10,
    )

    // Verify percentile ordering P10 < P50 < P90
    expect(male60_4k.p10).toBeLessThan(male60_4k.p50)
    expect(male60_4k.p90).toBeGreaterThan(male60_4k.p50)
  })

  it('adds an extrapolation note for ages above 80 while preserving valid bounds', () => {
    const curve85 = getIso7029Curve(85, 'male')
    expect(curve85.ageNote).toMatch(/18–80/i)
    for (const pt of curve85.points) {
      expect(pt.p90).toBeLessThanOrEqual(100)
      expect(pt.p10).toBeGreaterThanOrEqual(-10)
    }
  })

  it('classifies verdicts accurately from better than typical to noticeably below', () => {
    const sharp: EarThresholds = {
      250: 5,
      500: 5,
      1000: 5,
      2000: 5,
      4000: 10,
      6000: 10,
      8000: 15,
    }
    const typical60: EarThresholds = {
      250: 10,
      500: 10,
      1000: 10,
      2000: 15,
      4000: 25,
      6000: 30,
      8000: 35,
    }
    const slightlyBelow40: EarThresholds = {
      250: 15,
      500: 20,
      1000: 20,
      2000: 20,
      4000: 25,
      6000: 30,
      8000: 35,
    }
    const noticeablyBelow: EarThresholds = {
      250: 35,
      500: 45,
      1000: 45,
      2000: 50,
      4000: 60,
      6000: 65,
      8000: 70,
    }

    expect(calculatePTA4(sharp)).toBe(6.3)
    expect(classifyHearingVerdict(sharp, sharp, 60, 'male').category).toBe('better')
    expect(classifyHearingVerdict(typical60, typical60, 60, 'male').category).toBe(
      'typical',
    )
    expect(
      classifyHearingVerdict(slightlyBelow40, slightlyBelow40, 40, 'female')
        .category,
    ).toBe('slightly-below')
    expect(
      classifyHearingVerdict(noticeablyBelow, noticeablyBelow, 60, 'male')
        .category,
    ).toBe('noticeably-below')
  })
})
