import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, Mic, MicOff, ShieldAlert, Volume2 } from 'lucide-react'
import {
  AmbientNoiseMeter,
  type AmbientNoiseReading,
} from '../../audio/AmbientNoiseMeter'
import type { AmbientNoiseResult } from '../../types/audiology'

interface AmbientNoiseStepProps {
  result: AmbientNoiseResult
  onChange: (result: AmbientNoiseResult) => void
  onSkipAndContinue: () => void
}

export function AmbientNoiseStep({
  result,
  onChange,
  onSkipAndContinue,
}: AmbientNoiseStepProps) {
  const meterRef = useRef<AmbientNoiseMeter | null>(null)
  const [isListening, setIsListening] = useState(false)
  const [reading, setReading] = useState<AmbientNoiseReading | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      meterRef.current?.stop()
      meterRef.current = null
    }
  }, [])

  const startMeter = async () => {
    setErrorMsg(null)
    if (!meterRef.current) {
      meterRef.current = new AmbientNoiseMeter()
    }
    try {
      await meterRef.current.start((nextReading) => {
        setReading(nextReading)
        onChange({
          status: nextReading.status,
          estimatedDbA: nextReading.estimatedDbA,
        })
      })
      setIsListening(true)
    } catch (err) {
      setIsListening(false)
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Microphone access was declined or unavailable. You can safely skip this check.',
      )
    }
  }

  const stopMeter = () => {
    meterRef.current?.stop()
    setIsListening(false)
  }

  const handleSkip = () => {
    stopMeter()
    onChange({ status: 'skipped', estimatedDbA: null })
    onSkipAndContinue()
  }

  const displayDbA = reading?.estimatedDbA ?? result.estimatedDbA
  const activeStatus = reading?.status ?? (result.status !== 'skipped' ? result.status : null)
  const meterPercent = displayDbA
    ? Math.max(8, Math.min(100, ((displayDbA - 25) / 55) * 100))
    : 0

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-700">
          <Mic className="h-4 w-4" aria-hidden="true" />
          <span>Step 3 of 5 • Ambient Room Noise Check (Optional)</span>
        </div>
        <h2 className="text-2xl font-bold text-slate-900">
          Make sure your room is quiet
        </h2>
        <p className="text-sm leading-relaxed text-slate-600">
          Background noise can mask very soft test tones. You can briefly check room noise
          with your microphone (audio is analyzed locally and never recorded), or skip this
          step right away.
        </p>
      </div>

      {/* Meter Card */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Live Ambient Estimate
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-3xl font-bold tabular-nums text-slate-900">
                {displayDbA !== null ? `~${displayDbA} dBA` : '—'}
              </span>
              <span className="text-xs text-slate-500">
                {isListening ? 'Measuring live…' : 'Relative room estimate'}
              </span>
            </div>
          </div>

          {/* Status Pill */}
          {activeStatus === 'quiet' && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3.5 py-1.5 text-sm font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Quiet (Good to go)
            </span>
          )}
          {activeStatus === 'moderate' && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3.5 py-1.5 text-sm font-semibold text-amber-900">
              <Volume2 className="h-4 w-4" aria-hidden="true" />
              Moderate (Find a quieter room or enable ANC)
            </span>
          )}
          {activeStatus === 'loud' && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3.5 py-1.5 text-sm font-semibold text-rose-800">
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              Too Loud
            </span>
          )}
        </div>

        {/* Smooth Meter Bar */}
        <div className="space-y-2">
          <div className="h-4 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className={`h-full rounded-full transition-all duration-150 ${
                activeStatus === 'loud'
                  ? 'bg-rose-500'
                  : activeStatus === 'moderate'
                    ? 'bg-amber-500'
                    : 'bg-teal-600'
              }`}
              style={{ width: `${meterPercent}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] font-medium text-slate-500">
            <span>Quiet (&lt; 42 dBA)</span>
            <span>Moderate (42–55 dBA)</span>
            <span>Too Loud (&gt; 55 dBA)</span>
          </div>
        </div>

        {/* Mic Action Controls */}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          {!isListening ? (
            <button
              type="button"
              onClick={startMeter}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-teal-700 cursor-pointer"
            >
              <Mic className="h-4 w-4" aria-hidden="true" />
              <span>{displayDbA !== null ? 'Check Again' : 'Check Room Noise'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopMeter}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-100 cursor-pointer"
            >
              <MicOff className="h-4 w-4 text-slate-600" aria-hidden="true" />
              <span>Stop Microphone</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleSkip}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-100 cursor-pointer"
          >
            <span>Skip ambient check</span>
          </button>
        </div>

        {errorMsg && (
          <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            {errorMsg}
          </p>
        )}
      </div>
    </div>
  )
}
