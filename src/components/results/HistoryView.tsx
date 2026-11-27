import {
  ArrowLeft,
  Calendar,
  ExternalLink,
  Plus,
  Trash2,
} from 'lucide-react'
import { getTestConfidenceBadge } from '../../audiology/insights'
import { classifyHearingVerdict } from '../../audiology/iso7029'
import type { TestSession } from '../../types/audiology'

interface HistoryViewProps {
  sessions: TestSession[]
  onOpenSession: (session: TestSession, compareId?: string | null) => void
  onDeleteSession: (sessionId: string) => void
  onStartNew: () => void
  onBackHome: () => void
}

export function HistoryView({
  sessions,
  onOpenSession,
  onDeleteSession,
  onStartNew,
  onBackHome,
}: HistoryViewProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:underline cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Home</span>
          </button>
          <h1 className="text-2xl font-bold text-slate-900">
            Saved Hearing Screenings
          </h1>
          <p className="text-sm text-slate-600">
            Stored privately in your browser’s local storage. Open any record to inspect or
            compare curves over time.
          </p>
        </div>

        <button
          type="button"
          onClick={onStartNew}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New Screening</span>
        </button>
      </div>

      {sessions.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center space-y-4">
          <p className="text-slate-600">
            You haven’t saved any hearing screenings yet.
          </p>
          <button
            type="button"
            onClick={onStartNew}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-700 cursor-pointer"
          >
            Start Your First Screening
          </button>
        </div>
      ) : (
        <div className="grid gap-4">
          {sessions.map((session, idx) => {
            const verdict = classifyHearingVerdict(
              session.thresholds.left,
              session.thresholds.right,
              session.profile.age,
              session.profile.sex,
            )
            const badge = getTestConfidenceBadge(
              session.headphoneSetup,
              session.ambientNoise,
            )
            const previousForCompare = sessions[idx + 1] ?? sessions[0]
            const canCompare =
              sessions.length > 1 && previousForCompare.id !== session.id

            return (
              <article
                key={session.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:flex-row sm:items-center"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                      <Calendar className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
                      {new Date(session.createdAt).toLocaleString(undefined, {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </span>
                    <span>•</span>
                    <span>Age {session.profile.age}</span>
                    <span>•</span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-700">
                      {badge.label}
                    </span>
                  </div>

                  <div className="font-bold text-slate-900">{verdict.headline}</div>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 tabular-nums">
                    <span>
                      <strong className="text-blue-700">Left PTA:</strong>{' '}
                      {verdict.leftPTA4} dB
                    </span>
                    <span>
                      <strong className="text-red-700">Right PTA:</strong>{' '}
                      {verdict.rightPTA4} dB
                    </span>
                    <span>
                      <strong>High-Freq:</strong>{' '}
                      {session.highFrequency.highestDetectedHz
                        ? `${session.highFrequency.highestDetectedHz / 1000} kHz`
                        : '< 10 kHz'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenSession(session, null)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-800 transition hover:bg-teal-100 cursor-pointer"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>View Report</span>
                  </button>

                  {canCompare && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenSession(session, previousForCompare.id)
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
                    >
                      Compare
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onDeleteSession(session.id)}
                    aria-label="Delete saved session"
                    className="inline-flex items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
