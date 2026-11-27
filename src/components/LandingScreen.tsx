import {
  ArrowRight,
  CheckCircle2,
  Ear,
  History,
  Info,
  ShieldCheck,
  Sliders,
} from 'lucide-react'
import type { TestSession } from '../types/audiology'

interface LandingScreenProps {
  savedSessions: TestSession[]
  onStartScreening: () => void
  onOpenHistory: () => void
  onOpenLatestResult: (session: TestSession) => void
}

export function LandingScreen({
  savedSessions,
  onStartScreening,
  onOpenHistory,
  onOpenLatestResult,
}: LandingScreenProps) {
  const latest = savedSessions[0]

  return (
    <div className="space-y-8">
      {/* Hero Card */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-10">
        <div className="max-w-2xl space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50/80 px-3.5 py-1.5 text-xs font-semibold text-teal-800">
            <ShieldCheck className="h-4 w-4 text-teal-600" aria-hidden="true" />
            <span>ISO 7029:2017 Age-Referenced Screening • 100% Client-Side</span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-[42px] lg:leading-[1.15]">
            Check each ear’s hearing clarity against expected ranges for your age.
          </h1>

          <p className="text-base leading-relaxed text-slate-600 sm:text-lg">
            ClearTone guides you through headphone setup, ambient noise checking, and a
            calibrated pure-tone screening (250 Hz – 8 kHz plus extended highs) using a
            research-grounded modified Hughson-Westlake staircase—taking about 3–4 minutes.
          </p>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={onStartScreening}
              className="inline-flex items-center justify-center gap-2.5 rounded-2xl bg-teal-600 px-6 py-4 text-base font-semibold text-white shadow-sm transition hover:bg-teal-700 active:scale-[0.99] cursor-pointer"
            >
              <span>Start Hearing Screening</span>
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </button>

            {savedSessions.length > 0 && (
              <button
                type="button"
                onClick={onOpenHistory}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-4 text-base font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 cursor-pointer"
              >
                <History className="h-5 w-5 text-teal-600" aria-hidden="true" />
                <span>View Saved Results ({savedSessions.length})</span>
              </button>
            )}
          </div>

          {latest && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onOpenLatestResult(latest)}
                className="inline-flex items-center gap-2 text-sm font-medium text-teal-700 hover:text-teal-800 hover:underline cursor-pointer"
              >
                <span>
                  Resume viewing your latest screening from{' '}
                  {new Date(latest.createdAt).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {/* 3 Feature Highlights */}
        <div className="mt-8 grid gap-4 border-t border-slate-100 pt-8 sm:grid-cols-3">
          <div className="rounded-2xl bg-slate-50/90 p-4">
            <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-teal-100/80 text-teal-700">
              <Ear className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="text-sm font-semibold text-slate-900">
              Per-Ear Clinical Order
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              Tests Left and Right ears independently across 7 standard frequencies plus
              extended 10–16 kHz highs.
            </p>
          </div>

          <div className="rounded-2xl bg-slate-50/90 p-4">
            <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100/80 text-blue-700">
              <Sliders className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="text-sm font-semibold text-slate-900">
              Safe, Click-Free Audio
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              Pure native Web Audio with smooth attack/release ramps, stereo isolation, and a
              hard master output ceiling.
            </p>
          </div>

          <div className="rounded-2xl bg-slate-50/90 p-4">
            <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100/80 text-emerald-700">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="text-sm font-semibold text-slate-900">
              ISO 7029:2017 Comparison
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              Plots your custom audiogram against age- and sex-specific 10th–90th percentile
              bands with Speech Banana overlays.
            </p>
          </div>
        </div>
      </section>

      {/* Non-Intrusive Medical & Calibration Disclaimer */}
      <section
        aria-label="Medical disclaimer"
        className="rounded-2xl border border-slate-200/90 bg-slate-50/90 p-5 sm:p-6"
      >
        <div className="flex items-start gap-3.5">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-200/80 text-slate-700">
            <Info className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="space-y-1.5 text-sm leading-relaxed text-slate-600">
            <h2 className="font-semibold text-slate-800">
              Educational Hearing Screening — Not a Medical Diagnosis
            </h2>
            <p>
              ClearTone is designed for educational self-screening and longitudinal personal
              tracking. Consumer headphones and home rooms are not acoustically calibrated to
              clinical sound-booth standards, so results reflect{' '}
              <strong className="font-semibold text-slate-700">
                relative calibrated thresholds
              </strong>{' '}
              rather than certified dB SPL audiometry.
            </p>
            <p>
              If you experience sudden hearing loss, ear pain, ringing (tinnitus), dizziness,
              or notice a difference between your ears, please consult a licensed audiologist
              or physician.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
