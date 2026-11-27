import { useEffect, useState } from 'react'
import { Check, Info, RotateCcw, Sparkles, Volume2, X } from 'lucide-react'
import { sharedAudioEngine } from '../../audio/AudioEngine'
import {
  HIGH_FREQUENCIES,
  type HighFrequency,
  type HighFrequencyResult,
} from '../../types/audiology'

interface HighFreqCheckProps {
  referenceDbfs: number
  isGloballyMuted: boolean
  onClearGlobalMute: () => void
  onComplete: (result: HighFrequencyResult) => void
}

export function HighFreqCheck({
  referenceDbfs,
  isGloballyMuted,
  onClearGlobalMute,
  onComplete,
}: HighFreqCheckProps) {
  const [stepIdx, setStepIdx] = useState(0)
  const [mode, setMode] = useState<'binaural' | 'left' | 'right'>('binaural')
  const [hasPlayedCurrent, setHasPlayedCurrent] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [detected, setDetected] = useState<Record<HighFrequency, boolean>>({
    10000: false,
    12000: false,
    14000: false,
    16000: false,
  })

  const currentFreq = HIGH_FREQUENCIES[stepIdx]

  useEffect(() => {
    if (isGloballyMuted) {
      setIsPlaying(false)
    }
  }, [isGloballyMuted])

  useEffect(() => {
    return () => {
      sharedAudioEngine.stopAll()
    }
  }, [])

  const playCurrentTone = async (freqToPlay: HighFrequency = currentFreq) => {
    onClearGlobalMute()
    setIsPlaying(true)
    setHasPlayedCurrent(true)
    await sharedAudioEngine.playHighFrequencyTone({
      frequencyHz: freqToPlay,
      ear: mode === 'binaural' ? 'both' : mode,
      referenceDbfs,
      durationSec: 1.0,
    })
    window.setTimeout(() => {
      setIsPlaying(false)
    }, 1050)
  }

  const recordAnswer = (heard: boolean) => {
    sharedAudioEngine.stopAll()
    setIsPlaying(false)
    const updated = { ...detected, [currentFreq]: heard }
    setDetected(updated)

    if (stepIdx + 1 >= HIGH_FREQUENCIES.length) {
      const detectedFreqs = HIGH_FREQUENCIES.filter((f) => updated[f])
      const highestDetectedHz =
        detectedFreqs.length > 0
          ? detectedFreqs[detectedFreqs.length - 1]
          : null

      onComplete({
        testedFrequencies: [...HIGH_FREQUENCIES],
        detected: updated,
        highestDetectedHz,
        mode,
      })
    } else {
      setStepIdx((i) => i + 1)
      setHasPlayedCurrent(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-700">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Part B • Extended High-Frequency Check</span>
          </div>
          <span className="text-xs font-semibold text-slate-600">
            Tone {stepIdx + 1} of {HIGH_FREQUENCIES.length}
          </span>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {HIGH_FREQUENCIES.map((freq, idx) => (
            <div
              key={freq}
              className={`rounded-xl px-2 py-2 text-center text-xs font-semibold transition ${
                idx < stepIdx
                  ? detected[freq]
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-slate-100 text-slate-500'
                  : idx === stepIdx
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-400'
              }`}
            >
              {freq / 1000} kHz
            </div>
          ))}
        </div>
      </div>

      <section className="rounded-3xl border border-slate-200/80 bg-white p-6 text-center shadow-sm sm:p-10 space-y-6">
        <div className="space-y-2">
          <div className="text-4xl font-bold tabular-nums text-slate-900">
            {(currentFreq / 1000).toFixed(0)},000 Hz
          </div>
          <h2 className="text-lg font-semibold text-slate-700">
            Can you hear this high-pitched tone?
          </h2>
          <p className="mx-auto max-w-md text-sm text-slate-600">
            Tap <strong>Play Tone</strong> below, listen carefully, and let us know if you
            detect it. All tones are capped at a safe, gentle output level.
          </p>
        </div>

        {/* Channel Mode Selector */}
        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-semibold">
          {(['binaural', 'left', 'right'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`rounded-lg px-3 py-1.5 transition cursor-pointer ${
                mode === m
                  ? 'bg-white text-teal-800 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {m === 'binaural' ? 'Both Ears' : m === 'left' ? 'Left Ear' : 'Right Ear'}
            </button>
          ))}
        </div>

        {/* Play / Replay Tone Button */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => void playCurrentTone(currentFreq)}
            className={`inline-flex items-center gap-2.5 rounded-2xl px-7 py-4 text-base font-semibold text-white shadow-md transition cursor-pointer ${
              isPlaying
                ? 'bg-teal-700 ring-4 ring-teal-200 animate-soft-pulse'
                : 'bg-teal-600 hover:bg-teal-700'
            }`}
          >
            {hasPlayedCurrent ? (
              <RotateCcw className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Volume2 className="h-5 w-5" aria-hidden="true" />
            )}
            <span>
              {isPlaying
                ? `Playing ${currentFreq / 1000} kHz…`
                : hasPlayedCurrent
                  ? `Replay ${currentFreq / 1000} kHz Tone`
                  : `Play ${currentFreq / 1000} kHz Tone`}
            </span>
          </button>
        </div>

        {/* Answer Buttons */}
        <div className="grid gap-3 sm:grid-cols-2 pt-2">
          <button
            type="button"
            onClick={() => recordAnswer(true)}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-emerald-600 bg-emerald-50 px-6 py-4 text-base font-semibold text-emerald-900 transition hover:bg-emerald-100 cursor-pointer"
          >
            <Check className="h-5 w-5 text-emerald-700" aria-hidden="true" />
            <span>Yes, I Hear It</span>
          </button>

          <button
            type="button"
            onClick={() => recordAnswer(false)}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-slate-200 bg-white px-6 py-4 text-base font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 cursor-pointer"
          >
            <X className="h-5 w-5 text-slate-500" aria-hidden="true" />
            <span>I Don’t Hear It</span>
          </button>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-left text-xs leading-relaxed text-slate-600">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          <p>
            <strong>Hardware Note:</strong> Bluetooth audio codecs (SBC/AAC) and some
            headphone drivers naturally roll off above 14–16 kHz. Not hearing 16 kHz may
            reflect headphone limitations as well as normal adult hearing.
          </p>
        </div>
      </section>
    </div>
  )
}
