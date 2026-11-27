import { AlertTriangle, CheckCircle2, Headphones, Sparkles, Volume2 } from 'lucide-react'
import {
  HEADPHONE_SETUP_LABELS,
  type HeadphoneSetup,
} from '../../types/audiology'

interface HeadphoneStepProps {
  setup: HeadphoneSetup
  onChange: (setup: HeadphoneSetup) => void
}

const SETUP_OPTIONS: Array<{
  value: HeadphoneSetup
  badge?: string
  note: string
}> = [
  {
    value: 'over-ear-anc-on',
    badge: 'Recommended',
    note: 'Best passive seal + active low-frequency noise reduction (≤ 500 Hz).',
  },
  {
    value: 'over-ear-anc-off',
    note: 'Good stereo isolation; ensure your room is quiet for low tones.',
  },
  {
    value: 'in-ear-anc-on',
    note: 'Strong isolation when ear tips seal snugly with ANC enabled.',
  },
  {
    value: 'in-ear-anc-off',
    note: 'Make sure both tips fit evenly for balanced left/right readings.',
  },
  {
    value: 'speakers',
    note: 'Not recommended — cannot accurately isolate Left vs. Right ears.',
  },
]

export function HeadphoneStep({ setup, onChange }: HeadphoneStepProps) {
  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-700">
          <Headphones className="h-4 w-4" aria-hidden="true" />
          <span>Step 2 of 5 • Listening Hardware &amp; ANC</span>
        </div>
        <h2 className="text-2xl font-bold text-slate-900">
          What listening setup are you using?
        </h2>
        <p className="text-sm leading-relaxed text-slate-600">
          We record your headphone and Active Noise Cancelling (ANC) profile with your results
          so you can compare future tests under matching conditions.
        </p>
      </div>

      {/* ANC & Audio Processing Guidance */}
      <div className="rounded-2xl border border-teal-200/80 bg-teal-50/70 p-4 sm:p-5 space-y-2.5">
        <div className="flex items-center gap-2 text-sm font-semibold text-teal-900">
          <Sparkles className="h-4 w-4 text-teal-600 shrink-0" aria-hidden="true" />
          <span>Why Over-Ear Headphones + ANC On Yield the Best Home Results</span>
        </div>
        <ul className="space-y-1.5 text-sm text-teal-900/90 list-disc pl-5">
          <li>
            <strong>Blocks low-frequency room hum:</strong> Active Noise Cancelling reduces
            HVAC, fan, and traffic rumble at or below <strong>500 Hz</strong>, preventing soft
            low tones from being masked.
          </li>
          <li>
            <strong>Disable audio enhancements:</strong> Turn off{' '}
            <em>Spatial Audio</em>, <em>Dolby Atmos</em>, <em>Head Tracking</em>, or custom{' '}
            <em>EQ presets</em> in your device settings so tones remain flat and pure.
          </li>
        </ul>
      </div>

      {/* Options */}
      <div className="grid gap-3">
        {SETUP_OPTIONS.map((opt) => {
          const active = setup === opt.value
          const isSpeakers = opt.value === 'speakers'
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className={`flex w-full items-start justify-between gap-3 rounded-2xl border p-4 text-left transition cursor-pointer ${
                active
                  ? isSpeakers
                    ? 'border-amber-500 bg-amber-50/80 ring-1 ring-amber-500'
                    : 'border-teal-600 bg-teal-50/70 ring-1 ring-teal-600'
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
              }`}
              aria-pressed={active}
            >
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  {isSpeakers ? (
                    <Volume2 className="h-4 w-4 text-amber-600" aria-hidden="true" />
                  ) : (
                    <Headphones className="h-4 w-4 text-slate-600" aria-hidden="true" />
                  )}
                  <span className="font-semibold text-slate-900">
                    {HEADPHONE_SETUP_LABELS[opt.value]}
                  </span>
                  {opt.badge && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-teal-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      {opt.badge}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 pl-6">{opt.note}</p>
              </div>

              <span
                className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                  active
                    ? isSpeakers
                      ? 'border-amber-600 bg-amber-600'
                      : 'border-teal-600 bg-teal-600'
                    : 'border-slate-300 bg-white'
                }`}
              >
                {active && <span className="h-2 w-2 rounded-full bg-white" />}
              </span>
            </button>
          )
        })}
      </div>

      {/* Speakers Warning */}
      {setup === 'speakers' && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
        >
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-amber-600"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="font-semibold">
              Speakers Warning: Left &amp; Right Ear Accuracy Will Be Degraded
            </p>
            <p className="text-amber-900/90">
              Sound from external speakers reaches both ears at once, so ClearTone cannot
              reliably isolate left vs. right ear thresholds. We strongly recommend switching
              to headphones, though you may still proceed for a general binaural estimate.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
