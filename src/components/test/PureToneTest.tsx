import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Ear as EarIcon,
  Pause,
  Play,
  Sparkles,
  Volume2,
} from 'lucide-react'
import {
  createFrequencyStaircase,
  getNextInterStimulusDelayMs,
  recordStaircaseResponse,
  shouldScheduleCatchTrial,
  type FrequencyStaircaseState,
} from '../../audiology/staircase'
import { sharedAudioEngine } from '../../audio/AudioEngine'
import {
  TEST_FREQUENCIES_ORDER,
  type Ear,
  type EarThresholds,
  type TestFrequency,
} from '../../types/audiology'

interface PureToneTestProps {
  ear: Ear
  referenceDbfs: number
  isGloballyMuted: boolean
  onClearGlobalMute: () => void
  onComplete: (thresholds: EarThresholds, falseAlarms: number) => void
}

type TrialPhase = 'ready' | 'waiting' | 'presenting' | 'paused'

const TONE_DURATION_MS = 900
const RESPONSE_WINDOW_MS = 1600 // 900 ms tone + 700 ms post-tone reaction window

export function PureToneTest({
  ear,
  referenceDbfs,
  isGloballyMuted,
  onClearGlobalMute,
  onComplete,
}: PureToneTestProps) {
  const [freqIndex, setFreqIndex] = useState(0)
  const [staircase, setStaircase] = useState<FrequencyStaircaseState>(() =>
    createFrequencyStaircase(TEST_FREQUENCIES_ORDER[0]),
  )
  const [phase, setPhase] = useState<TrialPhase>('ready')
  const [rippleKey, setRippleKey] = useState(0)
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null)
  const [completedThresholds, setCompletedThresholds] = useState<
    Partial<EarThresholds>
  >({})
  const [totalFalseAlarms, setTotalFalseAlarms] = useState(0)

  const timerRef = useRef<number | null>(null)
  const activeTrialIsCatchRef = useRef(false)
  const respondedThisWindowRef = useRef(false)
  const phaseRef = useRef<TrialPhase>('ready')
  const staircaseRef = useRef(staircase)
  const freqIndexRef = useRef(freqIndex)
  const thresholdsRef = useRef(completedThresholds)
  const falseAlarmsRef = useRef(totalFalseAlarms)

  const effectivePhase: TrialPhase =
    isGloballyMuted && (phase === 'waiting' || phase === 'presenting')
      ? 'paused'
      : phase

  const currentFreq = TEST_FREQUENCIES_ORDER[freqIndex]
  const isLeft = ear === 'left'
  const showDevDemo =
    import.meta.env.DEV ||
    (typeof window !== 'undefined' &&
      window.location.search.includes('demo=1'))

  const clearTimers = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  // Keep refs synchronized outside render for React Compiler cleanliness
  useEffect(() => {
    staircaseRef.current = staircase
    freqIndexRef.current = freqIndex
    thresholdsRef.current = completedThresholds
    falseAlarmsRef.current = totalFalseAlarms
    phaseRef.current = effectivePhase
  }, [staircase, freqIndex, completedThresholds, totalFalseAlarms, effectivePhase])

  // Stop audio & timers cleanly on unmount
  useEffect(() => {
    return () => {
      clearTimers()
      sharedAudioEngine.stopAll()
    }
  }, [clearTimers])

  // Stop timers & audio if global Emergency Mute is triggered
  useEffect(() => {
    if (isGloballyMuted) {
      clearTimers()
      sharedAudioEngine.stopAll()
      phaseRef.current = 'paused'
    }
  }, [isGloballyMuted, clearTimers])

  const scheduleNextTrialRef = useRef<(state: FrequencyStaircaseState) => void>(
    () => {},
  )

  const advanceAfterResponse = useCallback(
    (heard: boolean, isCatch: boolean) => {
      clearTimers()
      const currentState = staircaseRef.current
      const nextState = recordStaircaseResponse(currentState, heard, isCatch)
      setStaircase(nextState)

      if (isCatch && heard) {
        const updatedFA = falseAlarmsRef.current + 1
        falseAlarmsRef.current = updatedFA
        setTotalFalseAlarms(updatedFA)
        setFeedbackMsg(
          'No tone was playing—wait until you clearly hear a tone before tapping.',
        )
      } else if (!isCatch && heard) {
        setFeedbackMsg(null)
      }

      if (nextState.locked && nextState.lockedThresholdDb !== null) {
        const freq = TEST_FREQUENCIES_ORDER[freqIndexRef.current]
        const nextThresholds: Partial<EarThresholds> = {
          ...thresholdsRef.current,
          [freq]: nextState.lockedThresholdDb,
        }
        thresholdsRef.current = nextThresholds
        setCompletedThresholds(nextThresholds)

        const nextIdx = freqIndexRef.current + 1
        if (nextIdx >= TEST_FREQUENCIES_ORDER.length) {
          sharedAudioEngine.stopAll()
          setPhase('paused')
          onComplete(
            nextThresholds as EarThresholds,
            falseAlarmsRef.current,
          )
          return
        }

        // Move to next frequency smoothly
        const nextFreq = TEST_FREQUENCIES_ORDER[nextIdx]
        freqIndexRef.current = nextIdx
        setFreqIndex(nextIdx)
        const freshStaircase = createFrequencyStaircase(nextFreq)
        staircaseRef.current = freshStaircase
        setStaircase(freshStaircase)
        scheduleNextTrialRef.current(freshStaircase)
      } else {
        scheduleNextTrialRef.current(nextState)
      }
    },
    [clearTimers, onComplete],
  )

  useEffect(() => {
    scheduleNextTrialRef.current = (stateForNext: FrequencyStaircaseState) => {
      clearTimers()
      setPhase('waiting')
      phaseRef.current = 'waiting'
      respondedThisWindowRef.current = false

      const isdMs = getNextInterStimulusDelayMs()
      timerRef.current = window.setTimeout(() => {
        if (phaseRef.current !== 'waiting') return

        const isCatch = shouldScheduleCatchTrial(stateForNext)
        activeTrialIsCatchRef.current = isCatch
        respondedThisWindowRef.current = false
        setPhase('presenting')
        phaseRef.current = 'presenting'

        if (!isCatch) {
          void sharedAudioEngine.playCalibratedTone({
            frequencyHz: stateForNext.frequency,
            ear,
            dbHl: stateForNext.currentDb,
            referenceDbfs,
            durationSec: TONE_DURATION_MS / 1000,
          })
        }

        timerRef.current = window.setTimeout(() => {
          if (
            phaseRef.current === 'presenting' &&
            !respondedThisWindowRef.current
          ) {
            advanceAfterResponse(false, isCatch)
          }
        }, RESPONSE_WINDOW_MS)
      }, isdMs)
    }
  }, [advanceAfterResponse, clearTimers, ear, referenceDbfs])

  const handleStartOrResume = async () => {
    onClearGlobalMute()
    await sharedAudioEngine.ensureUnlocked()
    setFeedbackMsg(null)
    scheduleNextTrialRef.current(staircaseRef.current)
  }

  const handlePause = () => {
    clearTimers()
    sharedAudioEngine.stopAll()
    setPhase('paused')
  }

  const handleHearResponse = useCallback(() => {
    if (phaseRef.current !== 'waiting' && phaseRef.current !== 'presenting') {
      return
    }
    setRippleKey((k) => k + 1)

    if (phaseRef.current === 'presenting') {
      if (respondedThisWindowRef.current) return
      respondedThisWindowRef.current = true
      advanceAfterResponse(true, activeTrialIsCatchRef.current)
    } else if (phaseRef.current === 'waiting') {
      // User tapped during inter-stimulus silence
      const updatedFA = falseAlarmsRef.current + 1
      falseAlarmsRef.current = updatedFA
      setTotalFalseAlarms(updatedFA)
      setFeedbackMsg(
        'No tone was playing—wait until you clearly hear a tone before tapping.',
      )
    }
  }, [advanceAfterResponse])

  // Spacebar shortcut for "I Hear It"
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        if (phaseRef.current === 'waiting' || phaseRef.current === 'presenting') {
          e.preventDefault()
          handleHearResponse()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleHearResponse])

  const handleDevSimulateEar = () => {
    clearTimers()
    sharedAudioEngine.stopAll()
    const synthetic: EarThresholds = isLeft
      ? { 250: 10, 500: 10, 1000: 10, 2000: 15, 4000: 20, 6000: 25, 8000: 30 }
      : { 250: 10, 500: 15, 1000: 10, 2000: 15, 4000: 25, 6000: 25, 8000: 30 }
    onComplete(synthetic, falseAlarmsRef.current)
  }

  const overallProgressPct = Math.round(
    ((freqIndex + Math.min(0.85, staircase.trialsCompleted / 10)) /
      TEST_FREQUENCIES_ORDER.length) *
      100,
  )

  const formatFreqLabel = (f: TestFrequency) =>
    f >= 1000 ? `${f / 1000} kHz` : `${f} Hz`

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Progress & Ear Banner */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                isLeft
                  ? 'bg-blue-100 text-blue-800'
                  : 'bg-red-100 text-red-800'
              }`}
            >
              <EarIcon className="h-3.5 w-3.5" aria-hidden="true" />
              {isLeft ? 'Left Ear (X)' : 'Right Ear (O)'}
            </span>
            <span className="text-sm font-semibold text-slate-700">
              Frequency {freqIndex + 1} of {TEST_FREQUENCIES_ORDER.length}
            </span>
          </div>

          <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold tabular-nums text-slate-600">
            Testing {formatFreqLabel(currentFreq)}
          </span>
        </div>

        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              isLeft ? 'bg-blue-600' : 'bg-red-600'
            }`}
            style={{ width: `${Math.max(5, overallProgressPct)}%` }}
          />
        </div>
      </div>

      {/* Main Screening Card */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-6 text-center shadow-sm sm:p-10 space-y-6">
        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-slate-900">
            {effectivePhase === 'ready'
              ? `Ready to screen your ${isLeft ? 'Left' : 'Right'} Ear`
              : effectivePhase === 'paused'
                ? 'Screening Paused'
                : 'Listen closely for soft pure tones'}
          </h2>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-slate-600">
            {effectivePhase === 'ready'
              ? 'Tones will play at irregular intervals—some very soft, plus occasional silent pauses. Press the button or tap Spacebar whenever you hear a tone.'
              : effectivePhase === 'paused'
                ? 'Take a moment whenever you need. Resume when you are ready to continue.'
                : 'Tap "I Hear It" or press the Spacebar as soon as you detect even a faint beep.'}
          </p>
        </div>

        {/* Interactive Action Area */}
        <div className="flex flex-col items-center justify-center py-4">
          {effectivePhase === 'ready' || effectivePhase === 'paused' ? (
            <button
              type="button"
              onClick={() => void handleStartOrResume()}
              className="inline-flex items-center gap-3 rounded-2xl bg-teal-600 px-8 py-4 text-lg font-semibold text-white shadow-md transition hover:bg-teal-700 active:scale-[0.98] cursor-pointer"
            >
              <Play className="h-5 w-5" aria-hidden="true" />
              <span>
                {effectivePhase === 'ready'
                  ? `Start ${isLeft ? 'Left' : 'Right'} Ear Screening`
                  : 'Resume Screening'}
              </span>
            </button>
          ) : (
            <div className="relative flex items-center justify-center">
              {rippleKey > 0 && (
                <span
                  key={rippleKey}
                  aria-hidden="true"
                  className={`animate-ripple pointer-events-none absolute inset-0 rounded-full border-4 ${
                    isLeft ? 'border-blue-400' : 'border-red-400'
                  }`}
                />
              )}
              <button
                type="button"
                onClick={handleHearResponse}
                className={`relative z-10 flex h-52 w-52 sm:h-56 sm:w-56 flex-col items-center justify-center gap-2 rounded-full text-white shadow-lg transition active:scale-95 cursor-pointer ${
                  isLeft
                    ? 'bg-blue-600 hover:bg-blue-700 ring-8 ring-blue-100'
                    : 'bg-red-600 hover:bg-red-700 ring-8 ring-red-100'
                }`}
              >
                <Volume2 className="h-9 w-9 opacity-90" aria-hidden="true" />
                <span className="text-2xl font-bold tracking-tight">
                  I Hear It
                </span>
                <span className="rounded-full bg-white/20 px-3 py-0.5 text-xs font-medium">
                  or press Spacebar
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Gentle False-Alarm / Status Feedback */}
        <div className="min-h-11 flex items-center justify-center">
          {feedbackMsg ? (
            <p
              role="status"
              className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-medium text-amber-900"
            >
              {feedbackMsg}
            </p>
          ) : effectivePhase === 'waiting' || effectivePhase === 'presenting' ? (
            <p className="inline-flex items-center gap-2 text-xs font-medium text-slate-500">
              <span className="h-2 w-2 rounded-full bg-teal-500 animate-pulse" />
              Screening active • Randomized intervals active
            </p>
          ) : null}
        </div>

        {/* Pause Control */}
        {(effectivePhase === 'waiting' || effectivePhase === 'presenting') && (
          <div className="flex justify-center pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={handlePause}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
            >
              <Pause className="h-4 w-4" aria-hidden="true" />
              <span>Pause Test</span>
            </button>
          </div>
        )}

        {/* Dev-only shortcut for automated verification */}
        {showDevDemo && (
          <div className="pt-3 border-t border-dashed border-slate-200">
            <button
              type="button"
              onClick={handleDevSimulateEar}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-teal-700 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Dev shortcut: Complete {isLeft ? 'Left' : 'Right'} Ear with sample thresholds</span>
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
