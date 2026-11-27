import { useState } from 'react'
import { Eye, Sparkles } from 'lucide-react'
import {
  EVERYDAY_SOUND_MARKERS,
  SPEECH_BANANA_PHONEMES,
  SPEECH_BANANA_POLYGON,
} from '../../audiology/speechBanana'
import {
  AUDIOGRAM_FREQUENCIES,
  type EarThresholds,
  type NormativeCurve,
  type TestFrequency,
} from '../../types/audiology'

interface AudiogramChartProps {
  left: EarThresholds
  right: EarThresholds
  normative: NormativeCurve
  compareThresholds?: {
    label: string
    left: EarThresholds
    right: EarThresholds
  } | null
}

type EarFilter = 'both' | 'left' | 'right'

const SVG_WIDTH = 760
const SVG_HEIGHT = 470
const PAD_LEFT = 62
const PAD_RIGHT = 96
const PAD_TOP = 46
const PAD_BOTTOM = 44

const PLOT_W = SVG_WIDTH - PAD_LEFT - PAD_RIGHT
const PLOT_H = SVG_HEIGHT - PAD_TOP - PAD_BOTTOM

const MIN_FREQ = 250
const MAX_FREQ = 8000
const MIN_DB = -10
const MAX_DB = 100

const Y_TICKS = [-10, 0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]

const SEVERITY_BANDS = [
  { label: 'Normal', from: -10, to: 20, color: '#ECFDF5', text: '#065F46' },
  { label: 'Mild', from: 20, to: 40, color: '#FEFCE8', text: '#854D0E' },
  { label: 'Moderate', from: 40, to: 55, color: '#FFF7ED', text: '#9A3412' },
  { label: 'Mod-Severe', from: 55, to: 70, color: '#FEF2F2', text: '#991B1B' },
  { label: 'Severe', from: 70, to: 100, color: '#FAF5FF', text: '#6B21A8' },
]

function freqToX(freqHz: number): number {
  const ratio = Math.log2(freqHz / MIN_FREQ) / Math.log2(MAX_FREQ / MIN_FREQ)
  return PAD_LEFT + ratio * PLOT_W
}

function dbToY(dbHl: number): number {
  const clamped = Math.max(MIN_DB, Math.min(MAX_DB, dbHl))
  const ratio = (clamped - MIN_DB) / (MAX_DB - MIN_DB)
  return PAD_TOP + ratio * PLOT_H
}

function formatFreqShort(f: TestFrequency): string {
  return f >= 1000 ? `${f / 1000}k` : `${f}`
}

export function AudiogramChart({
  left,
  right,
  normative,
  compareThresholds = null,
}: AudiogramChartProps) {
  const [earFilter, setEarFilter] = useState<EarFilter>('both')
  const [showSpeechBanana, setShowSpeechBanana] = useState(true)
  const [activeFreq, setActiveFreq] = useState<TestFrequency | null>(null)

  const normByFreq = Object.fromEntries(
    normative.points.map((p) => [p.frequency, p]),
  ) as Record<TestFrequency, (typeof normative.points)[number]>

  // Build ISO 7029 10th-90th percentile shaded polygon
  const p10Coords = normative.points.map(
    (p) => `${freqToX(p.frequency).toFixed(1)},${dbToY(p.p10).toFixed(1)}`,
  )
  const p90CoordsRev = [...normative.points]
    .reverse()
    .map((p) => `${freqToX(p.frequency).toFixed(1)},${dbToY(p.p90).toFixed(1)}`)
  const isoBandPoints = [...p10Coords, ...p90CoordsRev].join(' ')

  const isoMedianPoints = normative.points
    .map((p) => `${freqToX(p.frequency).toFixed(1)},${dbToY(p.p50).toFixed(1)}`)
    .join(' ')

  const speechBananaSvgPoints = SPEECH_BANANA_POLYGON.map(
    (pt) => `${freqToX(pt.frequencyHz).toFixed(1)},${dbToY(pt.dbHl).toFixed(1)}`,
  ).join(' ')

  const leftLinePoints = AUDIOGRAM_FREQUENCIES.map(
    (f) => `${freqToX(f).toFixed(1)},${dbToY(left[f]).toFixed(1)}`,
  ).join(' ')

  const rightLinePoints = AUDIOGRAM_FREQUENCIES.map(
    (f) => `${freqToX(f).toFixed(1)},${dbToY(right[f]).toFixed(1)}`,
  ).join(' ')

  const showLeft = earFilter === 'both' || earFilter === 'left'
  const showRight = earFilter === 'both' || earFilter === 'right'

  const sexLabel =
    normative.sex === 'male'
      ? 'Male'
      : normative.sex === 'female'
        ? 'Female'
        : 'Combined Avg'

  const hoveredNorm = activeFreq ? normByFreq[activeFreq] : null

  return (
    <div className="space-y-4">
      {/* Interactive Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-semibold"
          role="group"
          aria-label="Ear visibility filter"
        >
          {(
            [
              { id: 'both', label: 'Both Ears' },
              { id: 'left', label: 'Left Only (X)' },
              { id: 'right', label: 'Right Only (O)' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setEarFilter(opt.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition cursor-pointer ${
                earFilter === opt.id
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              aria-pressed={earFilter === opt.id}
            >
              <Eye className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
              <span>{opt.label}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowSpeechBanana((v) => !v)}
          className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
            showSpeechBanana
              ? 'border-amber-300 bg-amber-50 text-amber-900'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
          aria-pressed={showSpeechBanana}
        >
          <Sparkles className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
          <span>
            {showSpeechBanana
              ? 'Speech Banana & Sounds: On'
              : 'Show Speech Banana & Sounds'}
          </span>
        </button>
      </div>

      {/* Responsive SVG Container */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 sm:p-4">
        <svg
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          className="h-auto w-full select-none"
          role="img"
          aria-label={`Clinical audiogram from 250 Hz to 8000 Hz compared against ISO 7029:2017 ${sexLabel} age ${normative.age} normative range`}
          onMouseLeave={() => setActiveFreq(null)}
        >
          {/* Clinical Severity Background Margin Labels */}
          {SEVERITY_BANDS.map((band) => {
            const y1 = dbToY(band.from)
            const y2 = dbToY(band.to)
            return (
              <g key={band.label}>
                <rect
                  x={PAD_LEFT}
                  y={y1}
                  width={PLOT_W}
                  height={y2 - y1}
                  fill={band.color}
                  fillOpacity={0.35}
                />
                <text
                  x={PAD_LEFT + PLOT_W + 8}
                  y={(y1 + y2) / 2 + 3.5}
                  fontSize={10.5}
                  fontWeight={600}
                  fill={band.text}
                >
                  {band.label}
                </text>
              </g>
            )
          })}

          {/* Horizontal dB Gridlines */}
          {Y_TICKS.map((db) => {
            const y = dbToY(db)
            const isMajor = db === 0 || db === 20 || db === 40 || db === 60 || db === 80
            return (
              <g key={db}>
                <line
                  x1={PAD_LEFT}
                  y1={y}
                  x2={PAD_LEFT + PLOT_W}
                  y2={y}
                  stroke={db === 20 ? '#94A3B8' : '#E2E8F0'}
                  strokeWidth={db === 20 ? 1.2 : isMajor ? 1 : 0.75}
                  strokeDasharray={db === 20 ? '4 3' : undefined}
                />
                <text
                  x={PAD_LEFT - 10}
                  y={y + 4}
                  textAnchor="end"
                  fontSize={11}
                  fontWeight={db === 0 || db === 20 ? 700 : 500}
                  fill="#475569"
                >
                  {db}
                </text>
              </g>
            )
          })}

          {/* Vertical Logarithmic Frequency Gridlines */}
          {AUDIOGRAM_FREQUENCIES.map((freq) => {
            const x = freqToX(freq)
            const isHalfOctave = freq === 6000
            return (
              <g key={freq}>
                <line
                  x1={x}
                  y1={PAD_TOP}
                  x2={x}
                  y2={PAD_TOP + PLOT_H}
                  stroke={isHalfOctave ? '#E2E8F0' : '#CBD5E1'}
                  strokeWidth={isHalfOctave ? 0.9 : 1}
                  strokeDasharray={isHalfOctave ? '3 3' : undefined}
                />
                <text
                  x={x}
                  y={PAD_TOP - 14}
                  textAnchor="middle"
                  fontSize={11.5}
                  fontWeight={700}
                  fill="#0F172A"
                >
                  {formatFreqShort(freq)}
                </text>
              </g>
            )
          })}

          {/* Axis Titles */}
          <text
            x={PAD_LEFT + PLOT_W / 2}
            y={16}
            textAnchor="middle"
            fontSize={11}
            fontWeight={600}
            fill="#64748B"
          >
            Frequency (Hz) — Logarithmic Scale
          </text>
          <text
            transform={`translate(18, ${PAD_TOP + PLOT_H / 2}) rotate(-90)`}
            textAnchor="middle"
            fontSize={11}
            fontWeight={600}
            fill="#64748B"
          >
            Estimated Hearing Level (dB HL)
          </text>

          {/* Speech Banana & Everyday Sounds Overlay */}
          {showSpeechBanana && (
            <g aria-label="Speech Banana and Everyday Sounds Overlay">
              <polygon
                points={speechBananaSvgPoints}
                fill="#F59E0B"
                fillOpacity={0.14}
                stroke="#D97706"
                strokeOpacity={0.45}
                strokeWidth={1.25}
              />
              {SPEECH_BANANA_PHONEMES.map((ph) => (
                <text
                  key={ph.label}
                  x={freqToX(ph.frequencyHz)}
                  y={dbToY(ph.dbHl)}
                  textAnchor="middle"
                  fontSize={10.5}
                  fontWeight={700}
                  fill="#92400E"
                  fillOpacity={0.85}
                >
                  {ph.label}
                </text>
              ))}
              {EVERYDAY_SOUND_MARKERS.map((sound) => {
                const sx = freqToX(sound.frequencyHz)
                const sy = dbToY(sound.dbHl)
                return (
                  <g key={sound.id}>
                    <rect
                      x={sx - 44}
                      y={sy - 10}
                      width={88}
                      height={18}
                      rx={9}
                      fill="#FFFFFF"
                      fillOpacity={0.88}
                      stroke="#CBD5E1"
                      strokeWidth={0.8}
                    />
                    <text
                      x={sx}
                      y={sy + 2.5}
                      textAnchor="middle"
                      fontSize={9.2}
                      fontWeight={600}
                      fill="#475569"
                    >
                      {sound.label}
                    </text>
                  </g>
                )
              })}
            </g>
          )}

          {/* ISO 7029:2017 Shaded 10th-90th Percentile Band + Median */}
          <polygon
            points={isoBandPoints}
            fill="#0D9488"
            fillOpacity={0.14}
            stroke="#0D9488"
            strokeOpacity={0.28}
            strokeWidth={1}
          />
          <polyline
            points={isoMedianPoints}
            fill="none"
            stroke="#0F766E"
            strokeWidth={1.75}
            strokeDasharray="6 4"
          />

          {/* Optional Comparison Session Curves */}
          {compareThresholds && (
            <g opacity={0.45}>
              {showLeft && (
                <polyline
                  points={AUDIOGRAM_FREQUENCIES.map(
                    (f) =>
                      `${freqToX(f).toFixed(1)},${dbToY(compareThresholds.left[f]).toFixed(1)}`,
                  ).join(' ')}
                  fill="none"
                  stroke="#2563EB"
                  strokeWidth={1.75}
                  strokeDasharray="4 4"
                />
              )}
              {showRight && (
                <polyline
                  points={AUDIOGRAM_FREQUENCIES.map(
                    (f) =>
                      `${freqToX(f).toFixed(1)},${dbToY(compareThresholds.right[f]).toFixed(1)}`,
                  ).join(' ')}
                  fill="none"
                  stroke="#DC2626"
                  strokeWidth={1.75}
                  strokeDasharray="4 4"
                />
              )}
            </g>
          )}

          {/* Active Hover Column Highlight */}
          {activeFreq && (
            <line
              x1={freqToX(activeFreq)}
              y1={PAD_TOP}
              x2={freqToX(activeFreq)}
              y2={PAD_TOP + PLOT_H}
              stroke="#0D9488"
              strokeWidth={1.5}
              strokeOpacity={0.45}
            />
          )}

          {/* Left Ear Connected Line & Blue X Symbols */}
          {showLeft && (
            <g>
              <polyline
                points={leftLinePoints}
                fill="none"
                stroke="#2563EB"
                strokeWidth={2.5}
                strokeLinejoin="round"
              />
              {AUDIOGRAM_FREQUENCIES.map((freq) => {
                const x = freqToX(freq)
                const y = dbToY(left[freq])
                const isSelected = activeFreq === freq
                const r = isSelected ? 7.5 : 6
                return (
                  <g key={`L-${freq}`}>
                    <line
                      x1={x - r}
                      y1={y - r}
                      x2={x + r}
                      y2={y + r}
                      stroke="#2563EB"
                      strokeWidth={isSelected ? 3 : 2.5}
                      strokeLinecap="round"
                    />
                    <line
                      x1={x + r}
                      y1={y - r}
                      x2={x - r}
                      y2={y + r}
                      stroke="#2563EB"
                      strokeWidth={isSelected ? 3 : 2.5}
                      strokeLinecap="round"
                    />
                  </g>
                )
              })}
            </g>
          )}

          {/* Right Ear Connected Line & Red O Symbols */}
          {showRight && (
            <g>
              <polyline
                points={rightLinePoints}
                fill="none"
                stroke="#DC2626"
                strokeWidth={2.5}
                strokeLinejoin="round"
              />
              {AUDIOGRAM_FREQUENCIES.map((freq) => {
                const x = freqToX(freq)
                const y = dbToY(right[freq])
                const isSelected = activeFreq === freq
                return (
                  <circle
                    key={`R-${freq}`}
                    cx={x}
                    cy={y}
                    r={isSelected ? 7.5 : 6}
                    fill="#FFFFFF"
                    stroke="#DC2626"
                    strokeWidth={isSelected ? 3 : 2.5}
                  />
                )
              })}
            </g>
          )}

          {/* Accessible Hit Targets for Hover/Focus/Tap Tooltips */}
          {AUDIOGRAM_FREQUENCIES.map((freq) => {
            const x = freqToX(freq)
            return (
              <rect
                key={`hit-${freq}`}
                x={x - 24}
                y={PAD_TOP}
                width={48}
                height={PLOT_H}
                fill="transparent"
                className="cursor-pointer"
                tabIndex={0}
                role="button"
                aria-label={`${freq} Hz: Left ear ${left[freq]} dB, Right ear ${right[freq]} dB, ISO 7029 median ${normByFreq[freq].p50} dB`}
                onMouseEnter={() => setActiveFreq(freq)}
                onFocus={() => setActiveFreq(freq)}
                onClick={() =>
                  setActiveFreq((curr) => (curr === freq ? null : freq))
                }
              >
                <title>
                  {`${freq} Hz • Left: ${left[freq]} dB • Right: ${right[freq]} dB • ISO Median: ${normByFreq[freq].p50} dB`}
                </title>
              </rect>
            )
          })}

          {/* Border Frame */}
          <rect
            x={PAD_LEFT}
            y={PAD_TOP}
            width={PLOT_W}
            height={PLOT_H}
            fill="none"
            stroke="#CBD5E1"
            strokeWidth={1.2}
          />
        </svg>

        {/* Interactive Point Inspector Bar (works smoothly on both desktop hover & mobile tap) */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/90 px-4 py-2.5 text-xs">
          {activeFreq && hoveredNorm ? (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-slate-700">
              <span className="font-bold text-slate-900">
                {activeFreq >= 1000 ? `${activeFreq / 1000} kHz` : `${activeFreq} Hz`}
              </span>
              {showLeft && (
                <span className="font-semibold text-blue-700">
                  Left (X): {left[activeFreq]} dB HL
                </span>
              )}
              {showRight && (
                <span className="font-semibold text-red-700">
                  Right (O): {right[activeFreq]} dB HL
                </span>
              )}
              <span className="text-teal-800">
                ISO 7029 Median: <strong>{hoveredNorm.p50} dB</strong> (10th–90th:{' '}
                {hoveredNorm.p10} to {hoveredNorm.p90} dB)
              </span>
            </div>
          ) : (
            <span className="text-slate-500">
              Hover or tap any frequency column on the audiogram to inspect exact thresholds vs.
              your ISO 7029:2017 age benchmark.
            </span>
          )}
        </div>
      </div>

      {/* Clinical Legend */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600 px-1">
        <span className="inline-flex items-center gap-1.5 font-semibold text-blue-700">
          <span className="font-bold text-sm">✕</span> Left Ear
        </span>
        <span className="inline-flex items-center gap-1.5 font-semibold text-red-700">
          <span className="inline-block h-3 w-3 rounded-full border-2 border-red-600 bg-white" />
          Right Ear
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-5 rounded-xs border border-teal-500/40 bg-teal-500/20" />
          ISO 7029 Normal Band (10th–90th, Age {normative.age}, {sexLabel})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block w-5 border-t-2 border-dashed border-teal-700" />
          ISO 7029 Median
        </span>
        {compareThresholds && (
          <span className="inline-flex items-center gap-1.5 text-slate-500">
            <span className="inline-block w-5 border-t-2 border-dashed border-slate-500" />
            Comparing: {compareThresholds.label}
          </span>
        )}
      </div>
    </div>
  )
}
