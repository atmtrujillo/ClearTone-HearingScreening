import {
  AUDIOGRAM_FREQUENCIES,
  type BiologicalSex,
  type EarThresholds,
  type HighFrequency,
  type NormativeCurve,
  type NormativePoint,
  type TestFrequency,
  type VerdictSummary,
} from '../types/audiology'

/**
 * ISO 7029:2017 Table 1 coefficients (alpha_md, beta_md) and
 * dual-Gaussian baseline dispersion coefficients (b_u, b_l)
 * across all 7 tested audiometric frequencies (250 Hz through 8000 Hz)
 * for both male and female otologically normal populations.
 *
 * Median threshold shift relative to age 18:
 *   DeltaH_md(Y) = alpha_md * (Y - 18) ^ beta_md
 *
 * Asymmetric inter-subject standard deviations around the median:
 *   s_u = b_u + 0.445 * DeltaH_md(Y)   (upper half, poorer hearing -> 90th pct)
 *   s_l = b_l + 0.356 * DeltaH_md(Y)   (lower half, better hearing -> 10th pct)
 *
 * Percentiles using z_90 = 1.28155:
 *   P10 = DeltaH_md - 1.28155 * s_l
 *   P50 = DeltaH_md
 *   P90 = DeltaH_md + 1.28155 * s_u
 */
interface IsoFrequencyCoeff {
  alphaMd: number
  betaMd: number
  bu: number
  bl: number
}

export const ISO_7029_2017_COEFFICIENTS: Record<
  'male' | 'female',
  Record<TestFrequency, IsoFrequencyCoeff>
> = {
  male: {
    250: { alphaMd: 1.39e-4, betaMd: 2.832, bu: 6.67, bl: 5.34 },
    500: { alphaMd: 4.59e-4, betaMd: 2.537, bu: 6.12, bl: 4.89 },
    1000: { alphaMd: 7.02e-4, betaMd: 2.494, bu: 6.12, bl: 4.89 },
    2000: { alphaMd: 1.56e-3, betaMd: 2.404, bu: 6.67, bl: 5.34 },
    4000: { alphaMd: 3.40e-3, betaMd: 2.325, bu: 7.79, bl: 6.23 },
    6000: { alphaMd: 4.53e-3, betaMd: 2.315, bu: 8.34, bl: 6.67 },
    8000: { alphaMd: 5.06e-3, betaMd: 2.328, bu: 8.90, bl: 7.12 },
  },
  female: {
    250: { alphaMd: 3.98e-4, betaMd: 2.568, bu: 6.12, bl: 4.89 },
    500: { alphaMd: 2.61e-4, betaMd: 2.708, bu: 6.12, bl: 4.89 },
    1000: { alphaMd: 2.21e-4, betaMd: 2.805, bu: 6.12, bl: 4.89 },
    2000: { alphaMd: 3.12e-4, betaMd: 2.792, bu: 6.67, bl: 5.34 },
    4000: { alphaMd: 7.37e-4, betaMd: 2.660, bu: 7.23, bl: 5.78 },
    6000: { alphaMd: 1.47e-3, betaMd: 2.539, bu: 7.79, bl: 6.23 },
    8000: { alphaMd: 2.53e-3, betaMd: 2.439, bu: 8.34, bl: 6.67 },
  },
}

const Z_10_90 = 1.28155

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

function computeSingleSexPoint(
  frequency: TestFrequency,
  effectiveAge: number,
  sex: 'male' | 'female',
): NormativePoint {
  const { alphaMd, betaMd, bu, bl } = ISO_7029_2017_COEFFICIENTS[sex][frequency]
  const deltaAge = Math.max(0, effectiveAge - 18)
  const median = deltaAge === 0 ? 0 : alphaMd * Math.pow(deltaAge, betaMd)
  const su = bu + 0.445 * median
  const sl = bl + 0.356 * median

  const p10 = Math.max(-10, median - Z_10_90 * sl)
  const p50 = median
  const p90 = Math.min(100, median + Z_10_90 * su)

  return {
    frequency,
    p10: round1(p10),
    p50: round1(p50),
    p90: round1(p90),
  }
}

export function getIso7029Point(
  frequency: TestFrequency,
  age: number,
  sex: BiologicalSex,
): NormativePoint {
  const effectiveAge = Math.max(18, Math.min(90, age))

  if (sex === 'male' || sex === 'female') {
    return computeSingleSexPoint(frequency, effectiveAge, sex)
  }

  const male = computeSingleSexPoint(frequency, effectiveAge, 'male')
  const female = computeSingleSexPoint(frequency, effectiveAge, 'female')
  return {
    frequency,
    p10: round1((male.p10 + female.p10) / 2),
    p50: round1((male.p50 + female.p50) / 2),
    p90: round1((male.p90 + female.p90) / 2),
  }
}

export function getIso7029Curve(age: number, sex: BiologicalSex): NormativeCurve {
  let ageNote: string | null = null
  if (age < 18) {
    ageNote =
      'ISO 7029:2017 normative curves begin at age 18. Your results are compared against the 18-year-old young-adult reference baseline.'
  } else if (age > 80) {
    ageNote =
      'ISO 7029:2017 formally specifies normative curves for ages 18–80; reference ranges above 80 are smoothly extrapolated.'
  }

  const points = AUDIOGRAM_FREQUENCIES.map((frequency) =>
    getIso7029Point(frequency, age, sex),
  )

  return {
    age,
    sex,
    points,
    ageNote,
  }
}

const PTA4_FREQUENCIES: readonly TestFrequency[] = [500, 1000, 2000, 4000]
const HFA_FREQUENCIES: readonly TestFrequency[] = [4000, 6000, 8000]

export function calculatePTA4(thresholds: EarThresholds): number {
  const sum = PTA4_FREQUENCIES.reduce((acc, f) => acc + thresholds[f], 0)
  return round1(sum / PTA4_FREQUENCIES.length)
}

export function calculateHighFreqAvg(thresholds: EarThresholds): number {
  const sum = HFA_FREQUENCIES.reduce((acc, f) => acc + thresholds[f], 0)
  return round1(sum / HFA_FREQUENCIES.length)
}

export function classifyHearingVerdict(
  left: EarThresholds,
  right: EarThresholds,
  age: number,
  sex: BiologicalSex,
): VerdictSummary {
  const curve = getIso7029Curve(age, sex)
  const byFreq = Object.fromEntries(
    curve.points.map((p) => [p.frequency, p]),
  ) as Record<TestFrequency, NormativePoint>

  const leftPTA4 = calculatePTA4(left)
  const rightPTA4 = calculatePTA4(right)
  const worsePTA4 = Math.max(leftPTA4, rightPTA4)
  const betterPTA4 = Math.min(leftPTA4, rightPTA4)

  const leftHFA = calculateHighFreqAvg(left)
  const rightHFA = calculateHighFreqAvg(right)
  const worseHFA = Math.max(leftHFA, rightHFA)

  const expectedP10PTA4 = round1(
    PTA4_FREQUENCIES.reduce((acc, f) => acc + byFreq[f].p10, 0) / 4,
  )
  const expectedMedianPTA4 = round1(
    PTA4_FREQUENCIES.reduce((acc, f) => acc + byFreq[f].p50, 0) / 4,
  )
  const expectedP90PTA4 = round1(
    PTA4_FREQUENCIES.reduce((acc, f) => acc + byFreq[f].p90, 0) / 4,
  )
  const expectedP90HFA = round1(
    HFA_FREQUENCIES.reduce((acc, f) => acc + byFreq[f].p90, 0) / 3,
  )
  const expectedMedianHFA = round1(
    HFA_FREQUENCIES.reduce((acc, f) => acc + byFreq[f].p50, 0) / 3,
  )

  const ptaExcessOverP90 = worsePTA4 - expectedP90PTA4
  const hfaExcessOverP90 = worseHFA - expectedP90HFA

  let category: VerdictSummary['category']
  let headline: string
  let description: string

  if (ptaExcessOverP90 > 12 || worsePTA4 >= 40 || hfaExcessOverP90 > 18) {
    category = 'noticeably-below'
    headline = 'Noticeably below typical range — consider a clinical check'
    description =
      'One or more estimated hearing thresholds sit meaningfully below the typical ISO 7029:2017 range for your age. Consider scheduling a calibrated diagnostic hearing evaluation with an audiologist.'
  } else if (ptaExcessOverP90 > 2 || hfaExcessOverP90 > 4) {
    category = 'slightly-below'
    headline = 'Slightly below typical range for your age'
    description =
      'Your estimated thresholds dip modestly below the 90th-percentile age benchmark at some frequencies. Re-testing in a very quiet room with ANC headphones—or discussing with a hearing specialist if you notice difficulty in noise—is recommended.'
  } else if (
    worsePTA4 <= Math.max(expectedP10PTA4 + 3, expectedMedianPTA4 - 4) &&
    worseHFA <= expectedMedianHFA
  ) {
    category = 'better'
    headline = 'Better than typical for your age'
    description =
      'Both ears measured sharper than the ISO 7029:2017 age median across speech and high frequencies. Continue protecting your ears around loud sound sources to preserve this sensitivity.'
  } else {
    category = 'typical'
    headline = 'Consistent with typical hearing for your age'
    description =
      'Your estimated speech-frequency and high-frequency thresholds fall comfortably within the expected ISO 7029:2017 normal range (10th–90th percentile) for your age.'
  }

  return {
    category,
    headline,
    description,
    leftPTA4,
    rightPTA4,
    worsePTA4,
    betterPTA4,
    expectedMedianPTA4,
    expectedP10PTA4,
    expectedP90PTA4,
    leftHFA,
    rightHFA,
    expectedP90HFA,
  }
}

export interface HighFreqBadgeInfo {
  label: string
  typicalAgeRange: string
  detail: string
}

export function getHighFrequencyBadgeInfo(
  highestDetectedHz: HighFrequency | null,
): HighFreqBadgeInfo {
  switch (highestDetectedHz) {
    case 16000:
      return {
        label: '16 kHz detected',
        typicalAgeRange: 'Typical of under 30',
        detail:
          'You detected tones up to 16,000 Hz, reflecting strong extended high-frequency sensitivity.',
      }
    case 14000:
      return {
        label: '14 kHz detected',
        typicalAgeRange: 'Typical of ages 25–40',
        detail:
          'You detected tones up to 14,000 Hz. Note that many Bluetooth codecs and consumer headphone drivers naturally roll off above 14–16 kHz.',
      }
    case 12000:
      return {
        label: '12 kHz detected',
        typicalAgeRange: 'Typical of ages 35–50',
        detail:
          'You detected tones up to 12,000 Hz, which is common in adulthood and well above the core speech frequencies (500–4,000 Hz).',
      }
    case 10000:
      return {
        label: '10 kHz detected',
        typicalAgeRange: 'Typical of ages 50+',
        detail:
          'You detected 10,000 Hz while higher extended frequencies were inaudible—a normal age-related pattern or a hardware roll-off limit.',
      }
    default:
      return {
        label: 'Below 10 kHz',
        typicalAgeRange: 'Extended highs not detected',
        detail:
          'Extended tones at 10–16 kHz were not detected. This can reflect natural age-related high-frequency roll-off or headphone/Bluetooth output limits.',
      }
  }
}
