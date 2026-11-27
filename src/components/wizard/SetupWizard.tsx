import { useState } from 'react'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { sharedAudioEngine } from '../../audio/AudioEngine'
import type {
  AmbientNoiseResult,
  CalibrationData,
  HeadphoneSetup,
  UserProfile,
  WizardStep,
} from '../../types/audiology'
import { AmbientNoiseStep } from './AmbientNoiseStep'
import { CalibrationStep } from './CalibrationStep'
import { HeadphoneStep } from './HeadphoneStep'
import { ProfileStep } from './ProfileStep'
import { StereoCheckStep } from './StereoCheckStep'

interface SetupWizardProps {
  step: WizardStep
  profile: UserProfile
  headphoneSetup: HeadphoneSetup
  ambientNoise: AmbientNoiseResult
  calibration: CalibrationData
  isGloballyMuted: boolean
  onStepChange: (step: WizardStep) => void
  onProfileChange: (profile: UserProfile) => void
  onHeadphoneChange: (setup: HeadphoneSetup) => void
  onAmbientChange: (result: AmbientNoiseResult) => void
  onCalibrationChange: (calibration: CalibrationData) => void
  onAudioStarted: () => void
  onComplete: () => void
  onCancel: () => void
}

const STEPS: Array<{ id: WizardStep; shortLabel: string }> = [
  { id: 'profile', shortLabel: 'Profile' },
  { id: 'headphones', shortLabel: 'Headphones' },
  { id: 'ambient', shortLabel: 'Room Noise' },
  { id: 'stereo', shortLabel: 'Stereo L/R' },
  { id: 'calibration', shortLabel: 'Calibration' },
]

export function SetupWizard({
  step,
  profile,
  headphoneSetup,
  ambientNoise,
  calibration,
  isGloballyMuted,
  onStepChange,
  onProfileChange,
  onHeadphoneChange,
  onAmbientChange,
  onCalibrationChange,
  onAudioStarted,
  onComplete,
  onCancel,
}: SetupWizardProps) {
  const [leftVerified, setLeftVerified] = useState(false)
  const [rightVerified, setRightVerified] = useState(false)

  const currentIdx = STEPS.findIndex((s) => s.id === step)
  const isLastStep = currentIdx === STEPS.length - 1

  const goBack = () => {
    sharedAudioEngine.stopAll()
    if (currentIdx <= 0) {
      onCancel()
    } else {
      onStepChange(STEPS[currentIdx - 1].id)
    }
  }

  const goNext = () => {
    sharedAudioEngine.stopAll()
    if (isLastStep) {
      onComplete()
    } else {
      onStepChange(STEPS[currentIdx + 1].id)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Progress Stepper */}
      <nav aria-label="Setup steps" className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
        <ol className="grid grid-cols-5 gap-2">
          {STEPS.map((s, idx) => {
            const done = idx < currentIdx
            const active = idx === currentIdx
            return (
              <li key={s.id} className="flex flex-col items-center gap-1.5 text-center">
                <button
                  type="button"
                  onClick={() => {
                    if (idx <= currentIdx) {
                      sharedAudioEngine.stopAll()
                      onStepChange(s.id)
                    }
                  }}
                  disabled={idx > currentIdx}
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition ${
                    done
                      ? 'bg-teal-600 text-white cursor-pointer'
                      : active
                        ? 'bg-teal-50 text-teal-700 ring-2 ring-teal-600'
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {done ? <Check className="h-4 w-4" aria-hidden="true" /> : idx + 1}
                </button>
                <span
                  className={`text-[11px] font-medium leading-tight ${
                    active
                      ? 'text-teal-800 font-semibold'
                      : done
                        ? 'text-slate-700'
                        : 'text-slate-400'
                  }`}
                >
                  {s.shortLabel}
                </span>
              </li>
            )
          })}
        </ol>
      </nav>

      {/* Active Step Card */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
        {step === 'profile' && (
          <ProfileStep profile={profile} onChange={onProfileChange} />
        )}
        {step === 'headphones' && (
          <HeadphoneStep setup={headphoneSetup} onChange={onHeadphoneChange} />
        )}
        {step === 'ambient' && (
          <AmbientNoiseStep
            result={ambientNoise}
            onChange={onAmbientChange}
            onSkipAndContinue={() => onStepChange('stereo')}
          />
        )}
        {step === 'stereo' && (
          <StereoCheckStep
            leftVerified={leftVerified}
            rightVerified={rightVerified}
            onVerifyEar={(ear) => {
              if (ear === 'left') setLeftVerified(true)
              else setRightVerified(true)
            }}
            onAudioStarted={onAudioStarted}
          />
        )}
        {step === 'calibration' && (
          <CalibrationStep
            calibration={calibration}
            isGloballyMuted={isGloballyMuted}
            onChange={onCalibrationChange}
            onAudioStarted={onAudioStarted}
          />
        )}

        {/* Wizard Footer Navigation */}
        <div className="mt-8 flex items-center justify-between gap-3 border-t border-slate-100 pt-6">
          <button
            type="button"
            onClick={goBack}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{currentIdx === 0 ? 'Back to Home' : 'Back'}</span>
          </button>

          <button
            type="button"
            onClick={goNext}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 active:scale-[0.99] cursor-pointer"
          >
            <span>
              {isLastStep ? 'Begin Pure-Tone Screening' : 'Continue'}
            </span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  )
}
