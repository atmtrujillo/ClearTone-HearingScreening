import { useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  GitCompareArrows,
  History,
  Printer,
  RotateCcw,
  Sparkles,
} from 'lucide-react'
import {
  classifyHearingVerdict,
  getHighFrequencyBadgeInfo,
  getIso7029Curve,
} from '../../audiology/iso7029'
import {
  AUDIOGRAM_FREQUENCIES,
  HEADPHONE_SETUP_LABELS,
  type TestSession,
} from '../../types/audiology'
import { AudiogramChart } from './AudiogramChart'
import { InsightsPanel } from './InsightsPanel'

interface ResultsDashboardProps {
  session: TestSession
  allSessions: TestSession[]
  initialCompareId?: string | null
  onRetake: () => void
  onOpenHistory: () => void
}

export function ResultsDashboard({
  session,
  allSessions,
  initialCompareId = null,
  onRetake,
  onOpenHistory,
}: ResultsDashboardProps) {
  const [compareId, setCompareId] = useState<string>(initialCompareId ?? '')

  const normative = getIso7029Curve(session.profile.age, session.profile.sex)
  const verdict = classifyHearingVerdict(
    session.thresholds.left,
    session.thresholds.right,
    session.profile.age,
    session.profile.sex,
  )
  const hfBadge = getHighFrequencyBadgeInfo(
    session.highFrequency.highestDetectedHz,
  )

  const otherSessions = allSessions.filter((s) => s.id !== session.id)
  const compareSession = otherSessions.find((s) => s.id === compareId) ?? null

  const verdictColorClasses =
    verdict.category === 'better'
      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
      : verdict.category === 'typical'
        ? 'border-teal-200 bg-teal-50/70 text-teal-950'
        : verdict.category === 'slightly-below'
          ? 'border-amber-200 bg-amber-50/80 text-amber-950'
          : 'border-rose-200 bg-rose-50/80 text-rose-950'

  const verdictBadgeClasses =
    verdict.category === 'better'
      ? 'bg-emerald-600 text-white'
      : verdict.category === 'typical'
        ? 'bg-teal-600 text-white'
        : verdict.category === 'slightly-below'
          ? 'bg-amber-600 text-white'
          : 'bg-rose-600 text-white'

  const sexLabel =
    session.profile.sex === 'male'
      ? 'Male'
      : session.profile.sex === 'female'
        ? 'Female'
        : 'Combined average'

  const formattedDate = new Date(session.createdAt).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })

  return (
    <div className="space-y-6">
      {/* Print-Only Header */}
      <div className="print-only border-b-2 border-slate-900 pb-4 mb-4">
        <div className="flex items-baseline justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              ClearTone Hearing Screening Summary
            </h1>
            <p className="text-xs text-slate-600">
              Educational self-screening report • ISO 7029:2017 normative reference • Not a
              medical diagnosis
            </p>
          </div>
          <div className="text-right text-xs text-slate-700">
            <div>Date: {formattedDate}</div>
            <div>
              Profile: Age {session.profile.age}, {sexLabel}
            </div>
            <div>Setup: {HEADPHONE_SETUP_LABELS[session.headphoneSetup]}</div>
          </div>
        </div>
      </div>

      {/* Top Action Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            Screening Report • {formattedDate}
          </div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Does Your Hearing Match Your Age?
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 cursor-pointer"
          >
            <Printer className="h-4 w-4 text-teal-600" aria-hidden="true" />
            <span>Print / Save PDF</span>
          </button>

          <button
            type="button"
            onClick={onOpenHistory}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 cursor-pointer"
          >
            <History className="h-4 w-4 text-teal-600" aria-hidden="true" />
            <span>History ({allSessions.length})</span>
          </button>

          <button
            type="button"
            onClick={onRetake}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>New Screening</span>
          </button>
        </div>
      </div>

      {/* Headline Verdict + High-Frequency Sensitivity Row */}
      <div className="grid gap-4 lg:grid-cols-3">
        <section
          className={`print-card print-break-inside-avoid lg:col-span-2 rounded-3xl border p-6 shadow-sm space-y-4 ${verdictColorClasses}`}
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${verdictBadgeClasses}`}
            >
              {verdict.category === 'better' || verdict.category === 'typical' ? (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              ISO 7029:2017 Age Comparison (Age {session.profile.age}, {sexLabel})
            </span>
          </div>

          <h2 className="text-xl font-bold sm:text-2xl leading-snug">
            {verdict.headline}
          </h2>
          <p className="text-sm leading-relaxed opacity-90">{verdict.description}</p>

          {/* PTA4 Summary Pills */}
          <div className="grid grid-cols-3 gap-3 pt-1">
            <div className="rounded-2xl bg-white/85 p-3.5 text-slate-900 border border-black/5">
              <div className="text-[11px] font-semibold uppercase text-blue-700">
                Left Ear PTA
              </div>
              <div className="mt-0.5 text-xl font-bold tabular-nums">
                {verdict.leftPTA4} <span className="text-xs font-medium">dB</span>
              </div>
              <div className="text-[11px] text-slate-500">500–4k Hz avg</div>
            </div>

            <div className="rounded-2xl bg-white/85 p-3.5 text-slate-900 border border-black/5">
              <div className="text-[11px] font-semibold uppercase text-red-700">
                Right Ear PTA
              </div>
              <div className="mt-0.5 text-xl font-bold tabular-nums">
                {verdict.rightPTA4} <span className="text-xs font-medium">dB</span>
              </div>
              <div className="text-[11px] text-slate-500">500–4k Hz avg</div>
            </div>

            <div className="rounded-2xl bg-white/85 p-3.5 text-slate-900 border border-black/5">
              <div className="text-[11px] font-semibold uppercase text-teal-700">
                Age Expected
              </div>
              <div className="mt-0.5 text-xl font-bold tabular-nums">
                {verdict.expectedMedianPTA4}{' '}
                <span className="text-xs font-medium">dB</span>
              </div>
              <div className="text-[11px] text-slate-500">
                Normal ≤ {verdict.expectedP90PTA4} dB
              </div>
            </div>
          </div>

          {normative.ageNote && (
            <p className="text-xs opacity-80 pt-1">{normative.ageNote}</p>
          )}
        </section>

        {/* High-Frequency Sensitivity Badge Card */}
        <section className="print-card print-break-inside-avoid rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              High-Frequency Sensitivity
            </div>

            <div>
              <div className="text-2xl font-bold text-slate-900">
                {hfBadge.label}
              </div>
              <div className="mt-1 text-sm font-semibold text-teal-700">
                {hfBadge.typicalAgeRange}
              </div>
            </div>

            <p className="text-xs leading-relaxed text-slate-600">
              {hfBadge.detail}
            </p>
          </div>

          <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-slate-100">
            {session.highFrequency.testedFrequencies.map((f) => {
              const ok = session.highFrequency.detected[f]
              return (
                <div
                  key={f}
                  className={`rounded-lg py-1.5 text-center text-[11px] font-semibold ${
                    ok
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-slate-50 text-slate-400 border border-slate-200'
                  }`}
                >
                  {f / 1000}k {ok ? '✓' : '—'}
                </div>
              )
            })}
          </div>
        </section>
      </div>

      {/* Custom Interactive SVG Audiogram Section */}
      <section className="print-card print-break-inside-avoid rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Clinical Audiogram (250 Hz – 8,000 Hz)
            </h2>
            <p className="text-xs text-slate-500">
              Relative calibrated dB HL thresholds plotted on standard clinical orientation (0
              dB top = sharpest sensitivity).
            </p>
          </div>

          {otherSessions.length > 0 && (
            <div className="no-print flex items-center gap-2">
              <GitCompareArrows
                className="h-4 w-4 text-slate-500"
                aria-hidden="true"
              />
              <label htmlFor="compare-session" className="sr-only">
                Compare with saved session
              </label>
              <select
                id="compare-session"
                value={compareId}
                onChange={(e) => setCompareId(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700"
              >
                <option value="">Overlay previous session…</option>
                {otherSessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {new Date(s.createdAt).toLocaleDateString()} •{' '}
                    {HEADPHONE_SETUP_LABELS[s.headphoneSetup]}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <AudiogramChart
          left={session.thresholds.left}
          right={session.thresholds.right}
          normative={normative}
          compareThresholds={
            compareSession
              ? {
                  label: new Date(compareSession.createdAt).toLocaleDateString(),
                  left: compareSession.thresholds.left,
                  right: compareSession.thresholds.right,
                }
              : null
          }
        />
      </section>

      {/* Actionable Insights Panel */}
      <InsightsPanel session={session} />

      {/* Frequency Breakdown Table (helpful for clinicians & PDF printouts) */}
      <section className="print-card print-break-inside-avoid rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm space-y-4">
        <h3 className="text-base font-bold text-slate-900">
          Frequency Threshold Summary (Relative dB HL)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2 pr-4 font-semibold">Frequency</th>
                {AUDIOGRAM_FREQUENCIES.map((f) => (
                  <th key={f} className="py-2 px-2 text-center font-semibold">
                    {f >= 1000 ? `${f / 1000} kHz` : `${f} Hz`}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-blue-700">
                  Left Ear (X)
                </td>
                {AUDIOGRAM_FREQUENCIES.map((f) => (
                  <td key={f} className="py-2.5 px-2 text-center font-semibold">
                    {session.thresholds.left[f]}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-red-700">
                  Right Ear (O)
                </td>
                {AUDIOGRAM_FREQUENCIES.map((f) => (
                  <td key={f} className="py-2.5 px-2 text-center font-semibold">
                    {session.thresholds.right[f]}
                  </td>
                ))}
              </tr>
              <tr className="bg-teal-50/40">
                <td className="py-2.5 pr-4 font-medium text-teal-800">
                  ISO 7029 Median
                </td>
                {normative.points.map((pt) => (
                  <td key={pt.frequency} className="py-2.5 px-2 text-center text-teal-800">
                    {pt.p50}
                  </td>
                ))}
              </tr>
              <tr className="text-xs text-slate-500">
                <td className="py-2 pr-4">ISO 10th–90th Band</td>
                {normative.points.map((pt) => (
                  <td key={pt.frequency} className="py-2 px-2 text-center">
                    {pt.p10}–{pt.p90}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        <p className="text-xs leading-relaxed text-slate-500 pt-2 border-t border-slate-100">
          <strong>Disclaimer:</strong> ClearTone provides relative calibrated hearing
          screening estimates for personal education only and cannot replace calibrated
          clinical audiometry performed by a licensed audiologist.
        </p>
      </section>
    </div>
  )
}
