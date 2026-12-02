import { useState } from 'react'
import { AlertCircle, User } from 'lucide-react'
import type { BiologicalSex, UserProfile } from '../../types/audiology'

const MIN_AGE = 8
const MAX_AGE = 90

interface ProfileStepProps {
  profile: UserProfile
  onChange: (profile: UserProfile) => void
}

const SEX_OPTIONS: Array<{
  value: BiologicalSex
  title: string
  subtitle: string
}> = [
  {
    value: 'female',
    title: 'Female',
    subtitle: 'Uses ISO 7029:2017 female normative reference curves',
  },
  {
    value: 'male',
    title: 'Male',
    subtitle: 'Uses ISO 7029:2017 male normative reference curves',
  },
  {
    value: 'combined',
    title: 'Prefer not to say / Combined average',
    subtitle: 'Uses the arithmetic average of male and female ISO 7029:2017 curves',
  },
]

export function ProfileStep({ profile, onChange }: ProfileStepProps) {
  const [isEditingAge, setIsEditingAge] = useState(false)
  const [ageDraft, setAgeDraft] = useState(String(profile.age))

  const clampAge = (value: number) => Math.max(MIN_AGE, Math.min(MAX_AGE, value))

  const commitAge = (nextAge: number) => {
    const clamped = clampAge(nextAge)
    setAgeDraft(String(clamped))
    onChange({ ...profile, age: clamped })
  }

  const handleAgeInputChange = (raw: string) => {
    const digitsOnly = raw.replace(/\D/g, '').slice(0, 3)
    setAgeDraft(digitsOnly)
    if (digitsOnly === '') return
    const parsed = parseInt(digitsOnly, 10)
    if (!Number.isNaN(parsed) && parsed >= MIN_AGE && parsed <= MAX_AGE) {
      onChange({ ...profile, age: parsed })
    }
  }

  const handleAgeInputBlur = () => {
    setIsEditingAge(false)
    if (ageDraft.trim() === '') {
      setAgeDraft(String(profile.age))
      return
    }
    const parsed = parseInt(ageDraft, 10)
    if (Number.isNaN(parsed)) {
      setAgeDraft(String(profile.age))
      return
    }
    commitAge(parsed)
  }

  const displayedAge = isEditingAge ? ageDraft : String(profile.age)

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-700">
          <User className="h-4 w-4" aria-hidden="true" />
          <span>Step 1 of 5 • Reference Profile</span>
        </div>
        <h2 className="text-2xl font-bold text-slate-900">
          Personalize your ISO 7029:2017 age curve
        </h2>
        <p className="text-sm leading-relaxed text-slate-600">
          Hearing thresholds shift naturally with age and differ statistically by biological
          sex at higher frequencies. These details stay solely on your device.
        </p>
      </div>

      {/* Age Input */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label htmlFor="cleartone-age" className="text-sm font-semibold text-slate-900">
            Your Age (years)
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => commitAge(profile.age - 1)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white text-lg font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              aria-label="Decrease age"
            >
              −
            </button>
            <input
              id="cleartone-age"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={displayedAge}
              onFocus={() => {
                setAgeDraft(String(profile.age))
                setIsEditingAge(true)
              }}
              onChange={(e) => handleAgeInputChange(e.target.value)}
              onBlur={handleAgeInputBlur}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.currentTarget.blur()
                }
              }}
              className="h-10 w-20 rounded-xl border border-slate-300 bg-white text-center text-lg font-bold text-slate-900"
            />
            <button
              type="button"
              onClick={() => commitAge(profile.age + 1)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white text-lg font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              aria-label="Increase age"
            >
              +
            </button>
          </div>
        </div>

        <input
          type="range"
          min={12}
          max={90}
          value={Math.max(12, Math.min(90, profile.age))}
          onChange={(e) => commitAge(parseInt(e.target.value, 10))}
          aria-label="Age slider"
          className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-teal-600"
        />
        <div className="flex justify-between text-xs text-slate-500">
          <span>18 (ISO baseline)</span>
          <span>40</span>
          <span>60</span>
          <span>80</span>
          <span>90</span>
        </div>

        {profile.age < 18 && (
          <div className="flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50 p-3.5 text-sm text-sky-900">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" aria-hidden="true" />
            <p>
              <strong>Under 18 Note:</strong> ISO 7029:2017 normative benchmarks begin at age
              18. You can still take the screening—we will compare your results against the
              18-year-old young-adult reference baseline.
            </p>
          </div>
        )}

        {profile.age > 80 && (
          <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5 text-sm text-slate-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
            <p>
              ISO 7029:2017 formally specifies normative bands for ages 18–80. Ranges for ages
              81–90 are smoothly extrapolated for educational reference.
            </p>
          </div>
        )}
      </div>

      {/* Biological Sex Selection */}
      <div className="space-y-2.5">
        <div className="text-sm font-semibold text-slate-900">
          Reference Curve Selection (Biological Sex)
        </div>
        <div className="grid gap-3">
          {SEX_OPTIONS.map((opt) => {
            const active = profile.sex === opt.value
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChange({ ...profile, sex: opt.value })}
                className={`flex w-full items-start justify-between gap-3 rounded-2xl border p-4 text-left transition cursor-pointer ${
                  active
                    ? 'border-teal-600 bg-teal-50/70 ring-1 ring-teal-600'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                }`}
                aria-pressed={active}
              >
                <div>
                  <div className="font-semibold text-slate-900">{opt.title}</div>
                  <div className="mt-0.5 text-xs text-slate-600">{opt.subtitle}</div>
                </div>
                <span
                  className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                    active
                      ? 'border-teal-600 bg-teal-600'
                      : 'border-slate-300 bg-white'
                  }`}
                >
                  {active && <span className="h-2 w-2 rounded-full bg-white" />}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
