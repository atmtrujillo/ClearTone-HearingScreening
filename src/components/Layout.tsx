import type { ReactNode } from 'react'
import { Activity, History, VolumeX } from 'lucide-react'
import type { AppStage } from '../types/audiology'

interface LayoutProps {
  stage: AppStage
  showEmergencyMute: boolean
  isMuted: boolean
  savedCount: number
  onEmergencyMute: () => void
  onNavigateHome: () => void
  onOpenHistory: () => void
  children: ReactNode
}

export function Layout({
  stage,
  showEmergencyMute,
  isMuted,
  savedCount,
  onEmergencyMute,
  onNavigateHome,
  onOpenHistory,
  children,
}: LayoutProps) {
  const isInActiveTest =
    stage === 'test-left' ||
    stage === 'ear-switch' ||
    stage === 'test-right' ||
    stage === 'high-freq'

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FA] text-slate-900">
      <header className="no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={onNavigateHome}
            className="group flex items-center gap-2.5 rounded-xl px-1.5 py-1 text-left transition hover:bg-slate-100/80"
            aria-label="ClearTone Home"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm transition group-hover:bg-teal-700">
              <Activity className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <div className="text-base font-semibold tracking-tight text-slate-900 leading-tight">
                ClearTone
              </div>
              <div className="text-[11px] font-medium text-slate-500 leading-tight">
                Hearing Screening
              </div>
            </div>
          </button>

          <div className="flex items-center gap-2 sm:gap-3">
            {showEmergencyMute && (
              <button
                type="button"
                onClick={onEmergencyMute}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold shadow-sm transition cursor-pointer ${
                  isMuted
                    ? 'bg-rose-700 text-white ring-2 ring-rose-300'
                    : 'bg-rose-600 text-white hover:bg-rose-700'
                }`}
                aria-label="Emergency Mute and Stop Audio"
              >
                <VolumeX className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{isMuted ? 'Audio Stopped' : 'Mute / Stop'}</span>
              </button>
            )}

            {!isInActiveTest && stage !== 'history' && (
              <button
                type="button"
                onClick={onOpenHistory}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50 cursor-pointer"
              >
                <History className="h-4 w-4 text-teal-600" aria-hidden="true" />
                <span className="hidden sm:inline">Saved Results</span>
                {savedCount > 0 && (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-teal-50 px-1.5 text-xs font-semibold text-teal-700">
                    {savedCount}
                  </span>
                )}
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        {children}
      </main>

      <footer className="no-print border-t border-slate-200/70 bg-white/60">
        <div className="mx-auto flex max-w-5xl flex-col gap-1 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            Educational hearing screening tool referencing ISO 7029:2017. Not a medical diagnosis.
          </p>
          <p>All audio synthesis &amp; results stay 100% private in your browser.</p>
        </div>
      </footer>
    </div>
  )
}
