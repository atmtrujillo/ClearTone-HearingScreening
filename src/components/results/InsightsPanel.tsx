import { AlertTriangle, CheckCircle2, Info, ShieldCheck } from 'lucide-react'
import {
  analyzeClinicalInsights,
  getTestConfidenceBadge,
} from '../../audiology/insights'
import type { TestSession } from '../../types/audiology'

interface InsightsPanelProps {
  session: TestSession
}

export function InsightsPanel({ session }: InsightsPanelProps) {
  const insights = analyzeClinicalInsights(session)
  const confidence = getTestConfidenceBadge(
    session.headphoneSetup,
    session.ambientNoise,
  )

  const badgeStyles =
    confidence.level === 'high'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
      : confidence.level === 'moderate'
        ? 'border-teal-200 bg-teal-50 text-teal-900'
        : 'border-amber-200 bg-amber-50 text-amber-950'

  return (
    <section className="print-card print-break-inside-avoid rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-slate-900">
            Actionable Insights &amp; Test Conditions
          </h3>
          <p className="text-sm text-slate-600">
            Automated audiological pattern checks based on your left/right curve shapes.
          </p>
        </div>

        <div
          className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${badgeStyles}`}
        >
          <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{confidence.label}</span>
        </div>
      </div>

      <p className="rounded-xl bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-600">
        <strong>Confidence Note:</strong> {confidence.summary}
      </p>

      <div className="grid gap-3.5">
        {insights.map((item) => {
          const isAttention = item.severity === 'attention'
          const isCaution = item.severity === 'caution'
          return (
            <div
              key={item.id}
              className={`rounded-2xl border p-4 space-y-1.5 ${
                isAttention
                  ? 'border-rose-200 bg-rose-50/70'
                  : isCaution
                    ? 'border-amber-200 bg-amber-50/70'
                    : 'border-slate-200 bg-slate-50/60'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold text-sm text-slate-900">
                {isAttention || isCaution ? (
                  <AlertTriangle
                    className={`h-4 w-4 shrink-0 ${
                      isAttention ? 'text-rose-600' : 'text-amber-600'
                    }`}
                    aria-hidden="true"
                  />
                ) : item.id === 'balanced-profile' ? (
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                ) : (
                  <Info
                    className="h-4 w-4 shrink-0 text-teal-600"
                    aria-hidden="true"
                  />
                )}
                <span>{item.title}</span>
              </div>
              <p className="text-sm leading-relaxed text-slate-700">{item.detail}</p>
              <p className="text-xs font-medium text-slate-600 pt-0.5">
                Next step: {item.recommendation}
              </p>
            </div>
          )
        })}
      </div>
    </section>
  )
}
