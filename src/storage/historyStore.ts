import type { TestSession } from '../types/audiology'

const STORAGE_KEY = 'cleartone_sessions_v1'

export function loadSessions(): TestSession[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is TestSession =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.createdAt === 'string' &&
        Boolean(item.profile) &&
        Boolean(item.thresholds?.left) &&
        Boolean(item.thresholds?.right),
    )
  } catch {
    return []
  }
}

export function saveSession(session: TestSession): TestSession[] {
  const existing = loadSessions().filter((s) => s.id !== session.id)
  const updated = [session, ...existing]
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
  } catch {
    // Ignore storage quota errors gracefully
  }
  return updated
}

export function deleteSession(sessionId: string): TestSession[] {
  const updated = loadSessions().filter((s) => s.id !== sessionId)
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
  } catch {
    // Ignore storage errors
  }
  return updated
}

export function generateSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `ct-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}
