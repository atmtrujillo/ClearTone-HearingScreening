import { useEffect, useState } from 'react'
import { CheckCircle2, Headphones, Volume2 } from 'lucide-react'
import { sharedAudioEngine } from '../../audio/AudioEngine'

interface StereoCheckStepProps {
  leftVerified: boolean
  rightVerified: boolean
  onVerifyEar: (ear: 'left' | 'right') => void
  onAudioStarted: () => void
}

export function StereoCheckStep({
  leftVerified,
  rightVerified,
  onVerifyEar,
  onAudioStarted,
}: StereoCheckStepProps) {
  const [playingEar, setPlayingEar] = useState<'left' | 'right' | null>(null)

  useEffect(() => {
    return () => {
      sharedAudioEngine.stopAll()
    }
  }, [])

  const handlePlay = async (ear: 'left' | 'right') => {
    onAudioStarted()
    setPlayingEar(ear)
    await sharedAudioEngine.playStereoChime(ear)
    onVerifyEar(ear)
    window.setTimeout(() => {
      setPlayingEar((curr) => (curr === ear ? null : curr))
    }, 850)
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-700">
          <Headphones className="h-4 w-4" aria-hidden="true" />
          <span>Step 4 of 5 • Left / Right Stereo Isolation Check</span>
        </div>
        <h2 className="text-2xl font-bold text-slate-900">
          Verify your headphones are on the correct ears
        </h2>
        <p className="text-sm leading-relaxed text-slate-600">
          Tap each button below. You should hear a gentle melodic chime{' '}
          <strong>strictly in that ear only</strong>. If both chimes sound centered in the
          middle, check that Mono Audio is turned off in your device accessibility settings.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {/* Left Ear Button */}
        <button
          type="button"
          onClick={() => void handlePlay('left')}
          className={`group relative flex flex-col items-center justify-center gap-3 rounded-2xl border-2 p-7 text-center transition cursor-pointer ${
            playingEar === 'left'
              ? 'border-blue-600 bg-blue-50 shadow-md scale-[1.01]'
              : leftVerified
                ? 'border-blue-300 bg-blue-50/50 hover:border-blue-500'
                : 'border-slate-200 bg-white hover:border-blue-400 hover:bg-blue-50/30'
          }`}
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm">
            <Volume2 className="h-7 w-7" aria-hidden="true" />
          </div>
          <div>
            <div className="text-lg font-bold text-slate-900">Play Left Ear</div>
            <div className="mt-0.5 text-xs font-medium text-blue-700">
              Panned 100% Left (X)
            </div>
          </div>
          {leftVerified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-800">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Tested
            </span>
          )}
        </button>

        {/* Right Ear Button */}
        <button
          type="button"
          onClick={() => void handlePlay('right')}
          className={`group relative flex flex-col items-center justify-center gap-3 rounded-2xl border-2 p-7 text-center transition cursor-pointer ${
            playingEar === 'right'
              ? 'border-red-600 bg-red-50 shadow-md scale-[1.01]'
              : rightVerified
                ? 'border-red-300 bg-red-50/50 hover:border-red-500'
                : 'border-slate-200 bg-white hover:border-red-400 hover:bg-red-50/30'
          }`}
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-600 text-white shadow-sm">
            <Volume2 className="h-7 w-7" aria-hidden="true" />
          </div>
          <div>
            <div className="text-lg font-bold text-slate-900">Play Right Ear</div>
            <div className="mt-0.5 text-xs font-medium text-red-700">
              Panned 100% Right (O)
            </div>
          </div>
          {rightVerified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-800">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Tested
            </span>
          )}
        </button>
      </div>

      <p className="text-xs text-slate-500">
        Tip: In clinical audiograms, <strong>Left Ear</strong> is always plotted in{' '}
        <span className="font-semibold text-blue-700">Blue (X)</span> and{' '}
        <strong>Right Ear</strong> in{' '}
        <span className="font-semibold text-red-700">Red (O)</span>.
      </p>
    </div>
  )
}
