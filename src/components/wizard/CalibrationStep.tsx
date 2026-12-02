import { useEffect, useState } from 'react'
import { Info, Minus, Pause, Play, Plus, Sliders } from 'lucide-react'
import { sharedAudioEngine } from '../../audio/AudioEngine'
import type { CalibrationData } from '../../types/audiology'

interface CalibrationStepProps {
  calibration: CalibrationData
  isGloballyMuted: boolean
  onChange: (calibration: CalibrationData) => void
  onAudioStarted: () => void
}

const MIN_CAL_DBFS = -68
const MAX_CAL_DBFS = -18

export function CalibrationStep({
  calibration,
  isGloballyMuted,
  onChange,
  onAudioStarted,
}: CalibrationStepProps) {
  const [isPlaying, setIsPlaying] = useState(false)
  const activePlaying = isPlaying && !isGloballyMuted

  useEffect(() => {
    if (isGloballyMuted) {
      sharedAudioEngine.stopCalibrationPulse()
    }
  }, [isGloballyMuted])

  useEffect(() => {
    return () => {
      sharedAudioEngine.stopCalibrationPulse()
    }
  }, [])

  const toggleTone = async () => {
    if (activePlaying) {
      sharedAudioEngine.stopCalibrationPulse()
      setIsPlaying(false)
    } else {
      onAudioStarted()
      await sharedAudioEngine.startCalibrationPulse(calibration.referenceDbfs)
      setIsPlaying(true)
      if (!calibration.confirmed) {
        onChange({ ...calibration, confirmed: true })
      }
    }
  }

  const updateDbfs = (nextDbfs: number) => {
    const clamped = Math.max(MIN_CAL_DBFS, Math.min(MAX_CAL_DBFS, nextDbfs))
    sharedAudioEngine.updateCalibrationDbfs(clamped)
    onChange({ referenceDbfs: clamped, confirmed: true })
  }

  const pct =
    ((calibration.referenceDbfs - MIN_CAL_DBFS) /
      (MAX_CAL_DBFS - MIN_CAL_DBFS)) *
    100

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-700">
          <Sliders className="h-4 w-4" aria-hidden="true" />
          <span>Step 5 of 5 • Relative Volume Calibration</span>
        </div>
        <h2 className="text-2xl font-bold text-slate-900">
          Anchor your personal baseline volume
        </h2>
        <p className="text-sm leading-relaxed text-slate-600">
          First set your phone or computer volume to <strong>50%</strong> (halfway) and leave
          it unchanged for the rest of the screening. Then play the soft pulsed 1,000 Hz tone
          below and lower it until it is <strong>just barely audible</strong>.
        </p>
      </div>

      {/* 50% Device Volume Reminder */}
      <div className="flex items-center gap-3 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-3.5 text-sm text-teal-900">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-xs font-bold text-white">
          50%
        </span>
        <div>
          <span className="font-semibold">Set system volume to 50%</span> before adjusting
          the tone below. Avoid touching your hardware volume buttons once the test begins.
        </div>
      </div>

      {/* Interactive Pulsed 1 kHz Calibration Panel */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => void toggleTone()}
            className={`inline-flex items-center gap-2.5 rounded-2xl px-5 py-3 text-sm font-semibold shadow-sm transition cursor-pointer ${
              activePlaying
                ? 'bg-slate-900 text-white hover:bg-slate-800'
                : 'bg-teal-600 text-white hover:bg-teal-700'
            }`}
          >
            {activePlaying ? (
              <>
                <Pause className="h-4 w-4" aria-hidden="true" />
                <span>Pause 1,000 Hz Reference Tone</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>Play 1,000 Hz Reference Tone</span>
              </>
            )}
          </button>

          <div className="text-right">
            <div className="text-xs font-medium text-slate-500">
              Digital Anchor Level
            </div>
            <div className="text-lg font-bold tabular-nums text-slate-900">
              {calibration.referenceDbfs} dBFS
            </div>
          </div>
        </div>

        {/* Fine-Grained Slider + +/- Controls */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => updateDbfs(calibration.referenceDbfs - 2)}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 shadow-2xs transition hover:bg-slate-100 cursor-pointer"
              aria-label="Make reference tone quieter"
            >
              <Minus className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="flex-1 space-y-1.5">
              <input
                type="range"
                min={MIN_CAL_DBFS}
                max={MAX_CAL_DBFS}
                step={1}
                value={calibration.referenceDbfs}
                onChange={(e) => updateDbfs(Number(e.target.value))}
                aria-label="Reference tone volume calibration"
                className="h-2.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-teal-600"
              />
              <div className="flex justify-between text-xs font-medium text-slate-500">
                <span>Softer (Quieter)</span>
                <span>{Math.round(pct)}%</span>
                <span>Louder</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => updateDbfs(calibration.referenceDbfs + 2)}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 shadow-2xs transition hover:bg-slate-100 cursor-pointer"
              aria-label="Make reference tone louder"
            >
              <Plus className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5 text-xs leading-relaxed text-slate-600">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" aria-hidden="true" />
          <p>
            <strong>Relative Baseline Explanation:</strong> Because headphone sensitivity
            varies by model, this anchor maps your just-barely-audible 1,000 Hz reference to
            an estimated <strong>10 dB HL</strong> baseline. Your audiogram reflects calibrated
            relative hearing thresholds across frequencies rather than lab-certified dB SPL.
          </p>
        </div>
      </div>
    </div>
  )
}
