import {
  AUDIOGRAM_FREQUENCIES,
  HEADPHONE_SHORT_LABELS,
  type AmbientNoiseResult,
  type ClinicalInsight,
  type EarThresholds,
  type HeadphoneSetup,
  type TestConfidenceBadge,
  type TestFrequency,
  type TestSession,
} from '../types/audiology'

function formatHz(f: TestFrequency): string {
  return f >= 1000 ? `${f / 1000} kHz` : `${f} Hz`
}

export function getTestConfidenceBadge(
  headphoneSetup: HeadphoneSetup,
  ambientNoise: AmbientNoiseResult,
): TestConfidenceBadge {
  const hwLabel = HEADPHONE_SHORT_LABELS[headphoneSetup]
  const ambientLabel =
    ambientNoise.status === 'quiet'
      ? 'Quiet room'
      : ambientNoise.status === 'moderate'
        ? 'Moderate room noise'
        : ambientNoise.status === 'loud'
          ? 'Loud room'
          : 'Ambient check skipped'

  const label = `${hwLabel} • ${ambientLabel}`

  if (headphoneSetup === 'speakers' || ambientNoise.status === 'loud') {
    return {
      level: 'limited',
      label,
      summary:
        headphoneSetup === 'speakers'
          ? 'Speakers cannot isolate left and right ears accurately; treat thresholds as rough directional estimates.'
          : 'Elevated background noise can mask soft tones, especially at 250–500 Hz. Consider re-testing in a quieter environment.',
    }
  }

  if (
    (headphoneSetup === 'over-ear-anc-on' || headphoneSetup === 'in-ear-anc-on') &&
    ambientNoise.status === 'quiet'
  ) {
    return {
      level: 'high',
      label,
      summary:
        'Optimal home screening conditions: strong stereo isolation, active noise cancelling, and a quiet room.',
    }
  }

  return {
    level: 'moderate',
    label,
    summary:
      'Good home screening conditions. For maximum low-frequency accuracy, use over-ear ANC headphones in a quiet room.',
  }
}

export function detectAsymmetry(
  left: EarThresholds,
  right: EarThresholds,
): { detected: boolean; adjacentPairs: [TestFrequency, TestFrequency][]; worseEar: 'left' | 'right' | 'mixed' | null } {
  const adjacentPairs: [TestFrequency, TestFrequency][] = []
  let leftWorseCount = 0
  let rightWorseCount = 0

  for (let i = 0; i < AUDIOGRAM_FREQUENCIES.length - 1; i++) {
    const f1 = AUDIOGRAM_FREQUENCIES[i]
    const f2 = AUDIOGRAM_FREQUENCIES[i + 1]
    const diff1 = Math.abs(left[f1] - right[f1])
    const diff2 = Math.abs(left[f2] - right[f2])

    if (diff1 >= 15 && diff2 >= 15) {
      adjacentPairs.push([f1, f2])
      if (left[f1] > right[f1] && left[f2] > right[f2]) leftWorseCount++
      else if (right[f1] > left[f1] && right[f2] > left[f2]) rightWorseCount++
    }
  }

  if (adjacentPairs.length === 0) {
    return { detected: false, adjacentPairs: [], worseEar: null }
  }

  const worseEar =
    leftWorseCount > 0 && rightWorseCount === 0
      ? 'left'
      : rightWorseCount > 0 && leftWorseCount === 0
        ? 'right'
        : 'mixed'

  return { detected: true, adjacentPairs, worseEar }
}

export function detect4kHzNotch(thresholds: EarThresholds): boolean {
  const at4k = thresholds[4000]
  const at2k = thresholds[2000]
  const at8k = thresholds[8000]
  return at4k >= 25 && at4k - at2k >= 10 && at4k - at8k >= 10
}

export function detectHighFreqRollOff(thresholds: EarThresholds): boolean {
  const lowAvg = (thresholds[500] + thresholds[1000]) / 2
  const highAvg = (thresholds[6000] + thresholds[8000]) / 2
  return highAvg - lowAvg >= 20 && highAvg >= 30
}

export function analyzeClinicalInsights(session: TestSession): ClinicalInsight[] {
  const insights: ClinicalInsight[] = []
  const { left, right } = session.thresholds

  // 1. Left/Right Asymmetry (>= 15 dB at 2+ adjacent frequencies)
  const asymmetry = detectAsymmetry(left, right)
  if (asymmetry.detected) {
    const affectedFreqs = Array.from(
      new Set(asymmetry.adjacentPairs.flat()),
    ).map(formatHz)
    const earText =
      asymmetry.worseEar === 'left'
        ? 'your left ear measured less sensitive than your right ear'
        : asymmetry.worseEar === 'right'
          ? 'your right ear measured less sensitive than your left ear'
          : 'your left and right ears differed by 15 dB or more'

    insights.push({
      id: 'asymmetry',
      severity: 'attention',
      title: 'Left / Right Ear Asymmetry Detected',
      detail: `At adjacent frequencies (${affectedFreqs.join(', ')}), ${earText} by 15 dB or more. First confirm your headphone balance slider is centered and both earcups seal evenly.`,
      recommendation:
        'If this asymmetry persists on a re-test—or if you notice muffled hearing in one ear—consider a clinical evaluation with an audiologist or ENT.',
    })
  }

  // 2. 4 kHz Notch (classic noise-exposure pattern)
  const leftNotch = detect4kHzNotch(left)
  const rightNotch = detect4kHzNotch(right)
  if (leftNotch || rightNotch) {
    const earLabel =
      leftNotch && rightNotch
        ? 'both ears'
        : leftNotch
          ? 'your left ear'
          : 'your right ear'
    insights.push({
      id: 'notch-4k',
      severity: 'caution',
      title: '4 kHz Dip Pattern Observed',
      detail: `A localized sensitivity dip near 4 kHz appeared in ${earLabel} compared to neighboring 2 kHz and 8 kHz thresholds. In clinical audiology, a 4 kHz notch is commonly associated with cumulative loud-sound exposure (concerts, power tools, loud headphones).`,
      recommendation:
        'Use hearing protection in loud venues, follow the 60/60 headphone listening rule, and consider a baseline clinical audiogram.',
    })
  }

  // 3. High-frequency roll-off
  const leftRollOff = detectHighFreqRollOff(left)
  const rightRollOff = detectHighFreqRollOff(right)
  if (leftRollOff || rightRollOff) {
    const earLabel =
      leftRollOff && rightRollOff
        ? 'both ears'
        : leftRollOff
          ? 'your left ear'
          : 'your right ear'
    insights.push({
      id: 'hf-rolloff',
      severity: 'caution',
      title: 'High-Frequency Sensitivity Roll-Off',
      detail: `Thresholds at 6–8 kHz sloped downward relative to lower speech tones (500–1,000 Hz) in ${earLabel}. Higher frequencies carry crisp consonant cues ("s", "f", "th") that aid clarity in noisy rooms.`,
      recommendation:
        'Protect your hearing from high-volume exposure and share this screening summary with an audiologist if conversations in restaurants feel harder to follow.',
    })
  }

  // 4. Catch-trial false alarms consistency note
  const totalFalseAlarms = session.falseAlarms.left + session.falseAlarms.right
  if (totalFalseAlarms >= 3) {
    insights.push({
      id: 'false-alarms',
      severity: 'info',
      title: 'Response Timing Consistency Note',
      detail: `You tapped "I Hear It" ${totalFalseAlarms} times during silent catch periods. Clicking on anticipation can make thresholds appear slightly better than true audibility.`,
      recommendation:
        'For your next screening, relax and wait until you distinctly hear a pure tone before pressing the button.',
    })
  }

  // 5. Speakers warning reminder
  if (session.headphoneSetup === 'speakers') {
    insights.push({
      id: 'speakers-note',
      severity: 'info',
      title: 'Tested on Speakers (Limited Ear Isolation)',
      detail:
        'Because sound from loudspeakers reaches both ears simultaneously, left and right ear differences cannot be reliably isolated.',
      recommendation:
        'Repeat this screening with over-ear headphones (ideally with ANC enabled) for much clearer per-ear tracking.',
    })
  }

  // 6. Positive baseline insight if no clinical alerts were triggered
  if (insights.length === 0) {
    insights.push({
      id: 'balanced-profile',
      severity: 'info',
      title: 'Balanced Left & Right Hearing Profile',
      detail:
        'No significant left/right asymmetry (≥15 dB across adjacent frequencies) or localized 4 kHz dip was detected in this screening.',
      recommendation:
        'Save this baseline and consider re-checking annually under the same headphone setup to track changes over time.',
    })
  }

  return insights
}
