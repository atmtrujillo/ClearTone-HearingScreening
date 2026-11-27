import { ArrowRight, CheckCircle2, Ear } from 'lucide-react'

interface EarSwitchScreenProps {
  onContinueToRightEar: () => void
}

export function EarSwitchScreen({ onContinueToRightEar }: EarSwitchScreenProps) {
  return (
    <div className="mx-auto max-w-xl">
      <section className="rounded-3xl border border-slate-200/80 bg-white p-8 text-center shadow-sm sm:p-10 space-y-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            Halfway Through Part A
          </div>
          <h2 className="text-2xl font-bold text-slate-900">
            Left Ear Complete — Switching to Right Ear
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Great work! Take a short breath and keep your headphones seated evenly. Next,
            we will screen your <strong className="text-red-700">Right Ear</strong> across
            the same 7 frequencies.
          </p>
        </div>

        <div className="flex items-center justify-center gap-3 rounded-2xl bg-slate-50 p-4 text-xs text-slate-600">
          <Ear className="h-4 w-4 text-red-600 shrink-0" aria-hidden="true" />
          <span>Do not adjust your device volume between ears so L/R comparison stays accurate.</span>
        </div>

        <button
          type="button"
          onClick={onContinueToRightEar}
          className="inline-flex w-full sm:w-auto items-center justify-center gap-2.5 rounded-2xl bg-teal-600 px-8 py-4 text-base font-semibold text-white shadow-sm transition hover:bg-teal-700 cursor-pointer"
        >
          <span>Continue to Right Ear</span>
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </section>
    </div>
  )
}
