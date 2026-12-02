import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getIso7029Curve } from '../../audiology/iso7029'
import type { TestSession } from '../../types/audiology'
import { LandingScreen } from '../LandingScreen'
import { AudiogramChart } from '../results/AudiogramChart'
import { ResultsDashboard } from '../results/ResultsDashboard'
import { HeadphoneStep } from '../wizard/HeadphoneStep'
import { ProfileStep } from '../wizard/ProfileStep'

afterEach(() => {
  cleanup()
})

const sampleSession: TestSession = {
  id: 'session-ci-1',
  createdAt: '2026-11-27T21:00:00.000Z',
  profile: { age: 52, sex: 'male' },
  headphoneSetup: 'over-ear-anc-on',
  ambientNoise: { status: 'quiet', estimatedDbA: 34 },
  calibration: { referenceDbfs: -48, confirmed: true },
  thresholds: {
    left: { 250: 10, 500: 10, 1000: 10, 2000: 15, 4000: 20, 6000: 25, 8000: 30 },
    right: { 250: 10, 500: 15, 1000: 10, 2000: 15, 4000: 25, 6000: 25, 8000: 30 },
  },
  highFrequency: {
    testedFrequencies: [10000, 12000, 14000, 16000],
    detected: { 10000: true, 12000: true, 14000: false, 16000: false },
    highestDetectedHz: 12000,
    mode: 'binaural',
  },
  falseAlarms: { left: 0, right: 0 },
}

describe('ClearTone UI Components', () => {
  it('renders LandingScreen with medical disclaimer and start action', () => {
    const onStart = vi.fn()
    render(
      <LandingScreen
        savedSessions={[sampleSession]}
        onStartScreening={onStart}
        onOpenHistory={vi.fn()}
        onOpenLatestResult={vi.fn()}
      />,
    )

    expect(
      screen.getByText(/Educational Hearing Screening — Not a Medical Diagnosis/i),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /View Saved Results \(1\)/i })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Start Hearing Screening/i }))
    expect(onStart).toHaveBeenCalledTimes(1)
  })

  it('allows clearing and manually typing a new age in ProfileStep without getting stuck', () => {
    const onChange = vi.fn()
    render(<ProfileStep profile={{ age: 90, sex: 'male' }} onChange={onChange} />)

    const ageInput = screen.getByLabelText(/Your Age \(years\)/i) as HTMLInputElement
    fireEvent.focus(ageInput)

    // Deleting all digits leaves the field cleanly empty (no leftover "9")
    fireEvent.change(ageInput, { target: { value: '9' } })
    expect(ageInput.value).toBe('9')
    fireEvent.change(ageInput, { target: { value: '' } })
    expect(ageInput.value).toBe('')

    // Typing a fresh two-digit age ("4" then "2") works without premature clamping
    fireEvent.change(ageInput, { target: { value: '4' } })
    expect(ageInput.value).toBe('4')
    fireEvent.change(ageInput, { target: { value: '42' } })
    expect(ageInput.value).toBe('42')
    expect(onChange).toHaveBeenLastCalledWith({ age: 42, sex: 'male' })

    // Blurring an out-of-range value clamps cleanly to [8, 90]
    fireEvent.change(ageInput, { target: { value: '120' } })
    fireEvent.blur(ageInput)
    expect(onChange).toHaveBeenLastCalledWith({ age: 90, sex: 'male' })
  })

  it('shows under-18 ISO 7029 note in ProfileStep and Speakers warning in HeadphoneStep', () => {
    render(<ProfileStep profile={{ age: 15, sex: 'female' }} onChange={vi.fn()} />)
    expect(screen.getByText(/Under 18 Note:/i)).toBeInTheDocument()

    render(<HeadphoneStep setup="speakers" onChange={vi.fn()} />)
    expect(
      screen.getByText(/Speakers Warning: Left & Right Ear Accuracy Will Be Degraded/i),
    ).toBeInTheDocument()
  })

  it('renders interactive SVG AudiogramChart with toggles and point inspector', () => {
    const norm = getIso7029Curve(52, 'male')
    render(
      <AudiogramChart
        left={sampleSession.thresholds.left}
        right={sampleSession.thresholds.right}
        normative={norm}
      />,
    )

    expect(screen.getByRole('img', { name: /Clinical audiogram/i })).toBeInTheDocument()

    // Click 4000 Hz hit target and verify point inspector updates
    const hit4k = screen.getByRole('button', { name: /^4000 Hz:/i })
    fireEvent.click(hit4k)
    expect(screen.getByText(/Left \(X\): 20 dB HL/i)).toBeInTheDocument()
    expect(screen.getByText(/Right \(O\): 25 dB HL/i)).toBeInTheDocument()

    // Toggle Speech Banana off and back on
    const bananaBtn = screen.getByRole('button', { name: /Speech Banana & Sounds/i })
    expect(bananaBtn).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(bananaBtn)
    expect(bananaBtn).toHaveAttribute('aria-pressed', 'false')

    // Toggle Ear Visibility
    const leftOnlyBtn = screen.getByRole('button', { name: /Left Only \(X\)/i })
    fireEvent.click(leftOnlyBtn)
    expect(leftOnlyBtn).toHaveAttribute('aria-pressed', 'true')
  })

  it('renders ResultsDashboard with verdict, HF badge, confidence badge, and threshold table', () => {
    render(
      <ResultsDashboard
        session={sampleSession}
        allSessions={[sampleSession]}
        onRetake={vi.fn()}
        onOpenHistory={vi.fn()}
      />,
    )

    expect(screen.getByText(/Does Your Hearing Match Your Age\?/i)).toBeInTheDocument()
    expect(screen.getByText(/12 kHz detected/i)).toBeInTheDocument()
    expect(screen.getByText(/Over-ear • ANC On • Quiet room/i)).toBeInTheDocument()
    expect(screen.getByText(/Frequency Threshold Summary/i)).toBeInTheDocument()
  })
})
