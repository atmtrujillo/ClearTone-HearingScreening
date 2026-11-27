export interface SpeechBananaPhoneme {
  label: string
  frequencyHz: number
  dbHl: number
  group: 'vowel' | 'voiced' | 'fricative'
}

export interface EverydaySoundMarker {
  id: string
  label: string
  frequencyHz: number
  dbHl: number
}

/**
 * Closed polygon coordinates (frequencyHz, dbHl) approximating the
 * clinical "Speech Banana" envelope where everyday conversational speech
 * energy concentrates across 250 Hz – 6,000 Hz and ~20–55 dB HL.
 */
export const SPEECH_BANANA_POLYGON: readonly { frequencyHz: number; dbHl: number }[] = [
  { frequencyHz: 250, dbHl: 36 },
  { frequencyHz: 350, dbHl: 24 },
  { frequencyHz: 500, dbHl: 20 },
  { frequencyHz: 1000, dbHl: 22 },
  { frequencyHz: 2000, dbHl: 23 },
  { frequencyHz: 3500, dbHl: 21 },
  { frequencyHz: 5500, dbHl: 24 },
  { frequencyHz: 6500, dbHl: 34 },
  { frequencyHz: 5500, dbHl: 44 },
  { frequencyHz: 3500, dbHl: 48 },
  { frequencyHz: 2000, dbHl: 52 },
  { frequencyHz: 1000, dbHl: 54 },
  { frequencyHz: 500, dbHl: 52 },
  { frequencyHz: 250, dbHl: 46 },
]

export const SPEECH_BANANA_PHONEMES: readonly SpeechBananaPhoneme[] = [
  { label: 'm / n', frequencyHz: 300, dbHl: 35, group: 'voiced' },
  { label: 'u / o', frequencyHz: 480, dbHl: 40, group: 'vowel' },
  { label: 'b / d', frequencyHz: 750, dbHl: 36, group: 'voiced' },
  { label: 'a / e', frequencyHz: 1150, dbHl: 43, group: 'vowel' },
  { label: 'r / l', frequencyHz: 1650, dbHl: 38, group: 'voiced' },
  { label: 'ch / sh', frequencyHz: 2600, dbHl: 35, group: 'fricative' },
  { label: 'k / p', frequencyHz: 3400, dbHl: 31, group: 'fricative' },
  { label: 'f / th', frequencyHz: 4500, dbHl: 28, group: 'fricative' },
  { label: 's', frequencyHz: 5600, dbHl: 32, group: 'fricative' },
]

export const EVERYDAY_SOUND_MARKERS: readonly EverydaySoundMarker[] = [
  { id: 'leaves', label: 'Rustling leaves', frequencyHz: 1500, dbHl: 12 },
  { id: 'whisper', label: 'Soft whisper', frequencyHz: 800, dbHl: 22 },
  { id: 'birdsong', label: 'Birdsong', frequencyHz: 4200, dbHl: 14 },
  { id: 'conversation', label: 'Conversation', frequencyHz: 1000, dbHl: 62 },
  { id: 'dog', label: 'Dog barking', frequencyHz: 520, dbHl: 72 },
  { id: 'phone-ring', label: 'Phone / Alarm', frequencyHz: 3000, dbHl: 74 },
]
