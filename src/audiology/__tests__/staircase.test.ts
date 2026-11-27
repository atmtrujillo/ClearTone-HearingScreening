import { describe, expect, it } from 'vitest'
import {
  STAIRCASE_ISD_MAX_MS,
  STAIRCASE_ISD_MIN_MS,
  STAIRCASE_MAX_DB,
  STAIRCASE_MAX_TRIALS,
  STAIRCASE_MIN_DB,
  createFrequencyStaircase,
  getNextInterStimulusDelayMs,
  recordStaircaseResponse,
  shouldScheduleCatchTrial,
} from '../staircase'

function simulateListener(trueThresholdDb: number) {
  let state = createFrequencyStaircase(1000)
  let safety = 0
  while (!state.locked && safety < 40) {
    const heard = state.currentDb >= trueThresholdDb
    state = recordStaircaseResponse(state, heard, false)
    safety++
  }
  return state
}

describe('Modified Hughson-Westlake staircase algorithm', () => {
  it('descends 10 dB on heard and ascends 5 dB on miss', () => {
    let state = createFrequencyStaircase(1000, 40)
    // Trial 1: heard at 40 -> descend 10 dB to 30
    state = recordStaircaseResponse(state, true)
    expect(state.currentDb).toBe(30)
    expect(state.direction).toBe('descending')

    // Trial 2: missed at 30 -> ascend 5 dB to 35
    state = recordStaircaseResponse(state, false)
    expect(state.currentDb).toBe(35)
    expect(state.direction).toBe('ascending')
  })

  it('converges accurately across a wide range of true listener thresholds', () => {
    for (const trueDb of [0, 15, 25, 45, 65]) {
      const result = simulateListener(trueDb)
      expect(result.locked).toBe(true)
      expect(result.lockedThresholdDb).not.toBeNull()
      expect(Math.abs((result.lockedThresholdDb ?? 0) - trueDb)).toBeLessThanOrEqual(5)
      expect(result.trialsCompleted).toBeLessThanOrEqual(STAIRCASE_MAX_TRIALS)
    }
  })

  it('handles floor (-5 dB) and ceiling (85 dB) listeners cleanly without infinite loops', () => {
    const floorResult = simulateListener(-10)
    expect(floorResult.locked).toBe(true)
    expect(floorResult.lockedThresholdDb).toBe(STAIRCASE_MIN_DB)

    const ceilingResult = simulateListener(100)
    expect(ceilingResult.locked).toBe(true)
    expect(ceilingResult.lockedThresholdDb).toBe(STAIRCASE_MAX_DB)
  })

  it('handles silent catch trials without altering staircase level or direction', () => {
    let state = createFrequencyStaircase(2000, 40)
    state = recordStaircaseResponse(state, true) // 40 -> 30 descending
    const beforeDb = state.currentDb
    const beforeDir = state.direction
    const beforeTrials = state.trialsCompleted

    // False alarm during catch trial
    state = recordStaircaseResponse(state, true, true)
    expect(state.currentDb).toBe(beforeDb)
    expect(state.direction).toBe(beforeDir)
    expect(state.trialsCompleted).toBe(beforeTrials)
    expect(state.falseAlarms).toBe(1)
    expect(state.lastEvent).toBe('false-alarm')

    // Correct rejection during catch trial
    state = recordStaircaseResponse(state, false, true)
    expect(state.falseAlarms).toBe(1)
    expect(state.catchTrialsCompleted).toBe(2)
    expect(state.lastEvent).toBe('correct-rejection')
    expect(shouldScheduleCatchTrial(state, () => 0)).toBe(false) // capped at 2
  })

  it('generates randomized inter-stimulus delays strictly within 1.5s–3.2s', () => {
    expect(getNextInterStimulusDelayMs(() => 0)).toBe(STAIRCASE_ISD_MIN_MS)
    expect(getNextInterStimulusDelayMs(() => 1)).toBe(STAIRCASE_ISD_MAX_MS)
    const mid = getNextInterStimulusDelayMs(() => 0.5)
    expect(mid).toBeGreaterThanOrEqual(STAIRCASE_ISD_MIN_MS)
    expect(mid).toBeLessThanOrEqual(STAIRCASE_ISD_MAX_MS)
  })

  it('always terminates within STAIRCASE_MAX_TRIALS even with inconsistent alternating responses', () => {
    let state = createFrequencyStaircase(4000, 40)
    let flip = true
    while (!state.locked) {
      state = recordStaircaseResponse(state, flip, false)
      flip = !flip
    }
    expect(state.trialsCompleted).toBeLessThanOrEqual(STAIRCASE_MAX_TRIALS)
    expect(state.lockedThresholdDb).not.toBeNull()
  })
})
