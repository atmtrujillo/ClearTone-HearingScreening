export type BiologicalSex = 'male' | 'female' | 'combined'

export type TestFrequency = 250 | 500 | 1000 | 2000 | 4000 | 6000 | 8000

export type HighFrequency = 10000 | 12000 | 14000 | 16000

export type Ear = 'left' | 'right'

export type HeadphoneSetup =
  | 'over-ear-anc-on'
  | 'over-ear-anc-off'
  | 'in-ear-anc-on'
  | 'in-ear-anc-off'
  | 'speakers'

export type AmbientNoiseStatus = 'quiet' | 'moderate' | 'loud' | 'skipped'

export type AppStage =
  | 'landing'
  | 'wizard'
  | 'test-left'
  | 'ear-switch'
  | 'test-right'
  | 'high-freq'
  | 'results'
  | 'history'

export type WizardStep =
  | 'profile'
  | 'headphones'
  | 'ambient'
  | 'stereo'
  | 'calibration'

export interface UserProfile {
  age: number
  sex: BiologicalSex
}

export interface AmbientNoiseResult {
  status: AmbientNoiseStatus
  estimatedDbA: number | null
}

export interface CalibrationData {
  /** Digital level (dBFS, negative) where the 1 kHz reference tone was just barely audible */
  referenceDbfs: number
  /** Whether the user actively adjusted or confirmed calibration */
  confirmed: boolean
}

export type EarThresholds = Record<TestFrequency, number>

export interface HighFrequencyResult {
  testedFrequencies: HighFrequency[]
  detected: Record<HighFrequency, boolean>
  highestDetectedHz: HighFrequency | null
  mode: 'binaural' | 'left' | 'right'
}

export interface NormativePoint {
  frequency: TestFrequency
  p10: number
  p50: number
  p90: number
}

export interface NormativeCurve {
  age: number
  sex: BiologicalSex
  points: NormativePoint[]
  ageNote: string | null
}

export type VerdictCategory =
  | 'better'
  | 'typical'
  | 'slightly-below'
  | 'noticeably-below'

export interface VerdictSummary {
  category: VerdictCategory
  headline: string
  description: string
  leftPTA4: number
  rightPTA4: number
  worsePTA4: number
  betterPTA4: number
  expectedMedianPTA4: number
  expectedP10PTA4: number
  expectedP90PTA4: number
  leftHFA: number
  rightHFA: number
  expectedP90HFA: number
}

export interface ClinicalInsight {
  id: string
  severity: 'info' | 'caution' | 'attention'
  title: string
  detail: string
  recommendation: string
}

export interface TestConfidenceBadge {
  level: 'high' | 'moderate' | 'limited'
  label: string
  summary: string
}

export interface TestSession {
  id: string
  createdAt: string
  profile: UserProfile
  headphoneSetup: HeadphoneSetup
  ambientNoise: AmbientNoiseResult
  calibration: CalibrationData
  thresholds: {
    left: EarThresholds
    right: EarThresholds
  }
  highFrequency: HighFrequencyResult
  falseAlarms: {
    left: number
    right: number
  }
  isDemoSimulated?: boolean
}

export const AUDIOGRAM_FREQUENCIES: readonly TestFrequency[] = [
  250, 500, 1000, 2000, 4000, 6000, 8000,
] as const

export const TEST_FREQUENCIES_ORDER: readonly TestFrequency[] = [
  1000, 2000, 4000, 6000, 8000, 500, 250,
] as const

export const HIGH_FREQUENCIES: readonly HighFrequency[] = [
  10000, 12000, 14000, 16000,
] as const

export const HEADPHONE_SETUP_LABELS: Record<HeadphoneSetup, string> = {
  'over-ear-anc-on': 'Over-ear headphones (ANC On)',
  'over-ear-anc-off': 'Over-ear headphones (ANC Off)',
  'in-ear-anc-on': 'In-ear / Earbuds (ANC On)',
  'in-ear-anc-off': 'In-ear / Earbuds (ANC Off)',
  speakers: 'Speakers',
}

export const HEADPHONE_SHORT_LABELS: Record<HeadphoneSetup, string> = {
  'over-ear-anc-on': 'Over-ear • ANC On',
  'over-ear-anc-off': 'Over-ear • ANC Off',
  'in-ear-anc-on': 'In-ear • ANC On',
  'in-ear-anc-off': 'In-ear • ANC Off',
  speakers: 'Speakers',
}
