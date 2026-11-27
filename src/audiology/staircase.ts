import type { TestFrequency } from '../types/audiology'

export const STAIRCASE_MIN_DB = -5
export const STAIRCASE_MAX_DB = 85
export const STAIRCASE_START_DB = 40
export const STAIRCASE_DESCEND_STEP = 10
export const STAIRCASE_ASCEND_STEP = 5
export const STAIRCASE_MAX_TRIALS = 14
export const STAIRCASE_ISD_MIN_MS = 1500
export const STAIRCASE_ISD_MAX_MS = 3200

export type StaircaseDirection = 'initial' | 'descending' | 'ascending'

export type TrialEventKind =
  | 'hit'
  | 'miss'
  | 'false-alarm'
  | 'correct-rejection'

export interface TrialRecord {
  trialIndex: number
  dbHl: number | null // null for silent catch trial
  isCatchTrial: boolean
  heard: boolean
  directionBefore: StaircaseDirection
}

export interface FrequencyStaircaseState {
  frequency: TestFrequency
  currentDb: number
  direction: StaircaseDirection
  hasHeardAny: boolean
  trialsCompleted: number
  catchTrialsCompleted: number
  falseAlarms: number
  floorHits: number
  ceilingMisses: number
  ascendingHitsByLevel: Record<number, number>
  totalHitsByLevel: Record<number, number>
  history: TrialRecord[]
  locked: boolean
  lockedThresholdDb: number | null
  lastEvent: TrialEventKind | null
}

export function createFrequencyStaircase(
  frequency: TestFrequency,
  startDb: number = STAIRCASE_START_DB,
): FrequencyStaircaseState {
  return {
    frequency,
    currentDb: clampDb(startDb),
    direction: 'initial',
    hasHeardAny: false,
    trialsCompleted: 0,
    catchTrialsCompleted: 0,
    falseAlarms: 0,
    floorHits: 0,
    ceilingMisses: 0,
    ascendingHitsByLevel: {},
    totalHitsByLevel: {},
    history: [],
    locked: false,
    lockedThresholdDb: null,
    lastEvent: null,
  }
}

export function clampDb(db: number): number {
  const snapped = Math.round(db / 5) * 5
  return Math.max(STAIRCASE_MIN_DB, Math.min(STAIRCASE_MAX_DB, snapped))
}

/**
 * Computes randomized inter-stimulus delay between 1.5s and 3.2s
 * to prevent rhythmic anticipation/guessing.
 */
export function getNextInterStimulusDelayMs(
  rng: () => number = Math.random,
): number {
  const clamped = Math.max(0, Math.min(1, rng()))
  return Math.round(
    STAIRCASE_ISD_MIN_MS +
      clamped * (STAIRCASE_ISD_MAX_MS - STAIRCASE_ISD_MIN_MS),
  )
}

/**
 * Schedules occasional silent catch trials (~15% chance) after at least 1 real
 * trial, capped at 2 catch trials per frequency so total test time stays ~3-4 min.
 */
export function shouldScheduleCatchTrial(
  state: FrequencyStaircaseState,
  rng: () => number = Math.random,
): boolean {
  if (state.locked) return false
  if (state.trialsCompleted < 1) return false
  if (state.catchTrialsCompleted >= 2) return false
  const lastRecord = state.history[state.history.length - 1]
  if (lastRecord?.isCatchTrial) return false
  return rng() < 0.16
}

/**
 * Pure transition function for the modified Hughson-Westlake procedure:
 * - Catch trials never alter the staircase level or direction.
 * - Initial miss before first heard response jumps +20 dB to reach audibility swiftly.
 * - Heard response descends 10 dB; Missed response ascends 5 dB.
 * - Locks threshold at the lowest level heard consistently on >= 2 ascending runs
 *   (or floor/ceiling double confirmation, or max trial cap fallback).
 */
export function recordStaircaseResponse(
  state: FrequencyStaircaseState,
  heard: boolean,
  isCatchTrial: boolean = false,
): FrequencyStaircaseState {
  if (state.locked) {
    return state
  }

  // Handle silent catch trial without disturbing threshold tracking
  if (isCatchTrial) {
    const record: TrialRecord = {
      trialIndex: state.history.length + 1,
      dbHl: null,
      isCatchTrial: true,
      heard,
      directionBefore: state.direction,
    }
    return {
      ...state,
      catchTrialsCompleted: state.catchTrialsCompleted + 1,
      falseAlarms: state.falseAlarms + (heard ? 1 : 0),
      history: [...state.history, record],
      lastEvent: heard ? 'false-alarm' : 'correct-rejection',
    }
  }

  const level = state.currentDb
  const trialsCompleted = state.trialsCompleted + 1
  const record: TrialRecord = {
    trialIndex: state.history.length + 1,
    dbHl: level,
    isCatchTrial: false,
    heard,
    directionBefore: state.direction,
  }

  const ascendingHitsByLevel = { ...state.ascendingHitsByLevel }
  const totalHitsByLevel = { ...state.totalHitsByLevel }
  let floorHits = state.floorHits
  let ceilingMisses = state.ceilingMisses
  let hasHeardAny = state.hasHeardAny
  let nextDb = level
  let nextDirection: StaircaseDirection = state.direction
  let locked = false
  let lockedThresholdDb: number | null = null

  if (heard) {
    hasHeardAny = true
    totalHitsByLevel[level] = (totalHitsByLevel[level] ?? 0) + 1
    ceilingMisses = 0

    if (state.direction === 'ascending') {
      ascendingHitsByLevel[level] = (ascendingHitsByLevel[level] ?? 0) + 1
      if (ascendingHitsByLevel[level] >= 2) {
        locked = true
        lockedThresholdDb = level
      }
    }

    if (!locked && level <= STAIRCASE_MIN_DB) {
      floorHits += 1
      if (floorHits >= 2) {
        locked = true
        lockedThresholdDb = STAIRCASE_MIN_DB
      }
    } else if (level > STAIRCASE_MIN_DB) {
      floorHits = 0
    }

    if (!locked) {
      nextDb = clampDb(level - STAIRCASE_DESCEND_STEP)
      nextDirection = 'descending'
    }
  } else {
    // Missed tone
    floorHits = 0
    if (level >= STAIRCASE_MAX_DB) {
      ceilingMisses += 1
      if (ceilingMisses >= 2) {
        locked = true
        lockedThresholdDb = STAIRCASE_MAX_DB
      }
    } else {
      ceilingMisses = 0
    }

    if (!locked) {
      if (!hasHeardAny) {
        // Familiarization boost (+20 dB) until first heard presentation
        nextDb = clampDb(level + 20)
        nextDirection = 'initial'
      } else {
        nextDb = clampDb(level + STAIRCASE_ASCEND_STEP)
        nextDirection = 'ascending'
      }
    }
  }

  // Max-trial safety cap so screening reliably finishes in ~3-4 minutes
  if (!locked && trialsCompleted >= STAIRCASE_MAX_TRIALS) {
    locked = true
    lockedThresholdDb = resolveFallbackThreshold(
      ascendingHitsByLevel,
      totalHitsByLevel,
      nextDb,
      hasHeardAny,
    )
  }

  return {
    ...state,
    currentDb: nextDb,
    direction: nextDirection,
    hasHeardAny,
    trialsCompleted,
    floorHits,
    ceilingMisses,
    ascendingHitsByLevel,
    totalHitsByLevel,
    history: [...state.history, record],
    locked,
    lockedThresholdDb,
    lastEvent: heard ? 'hit' : 'miss',
  }
}

function resolveFallbackThreshold(
  ascendingHitsByLevel: Record<number, number>,
  totalHitsByLevel: Record<number, number>,
  fallbackDb: number,
  hasHeardAny: boolean,
): number {
  if (!hasHeardAny) {
    return STAIRCASE_MAX_DB
  }

  // Prefer the lowest level with any ascending hit
  const ascendingLevels = Object.entries(ascendingHitsByLevel)
    .filter(([, count]) => count >= 1)
    .map(([db]) => Number(db))
    .sort((a, b) => a - b)

  if (ascendingLevels.length > 0) {
    return ascendingLevels[0]
  }

  // Next prefer lowest level heard at least twice overall
  const multiHitLevels = Object.entries(totalHitsByLevel)
    .filter(([, count]) => count >= 2)
    .map(([db]) => Number(db))
    .sort((a, b) => a - b)

  if (multiHitLevels.length > 0) {
    return multiHitLevels[0]
  }

  // Otherwise lowest level heard at all
  const anyHitLevels = Object.keys(totalHitsByLevel)
    .map(Number)
    .sort((a, b) => a - b)

  return anyHitLevels.length > 0 ? anyHitLevels[0] : clampDb(fallbackDb)
}
