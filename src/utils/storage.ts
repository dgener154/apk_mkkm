import type { ActiveExamSession, ExamHistoryEntry, ExamSettings } from '../types';

const SETTINGS_KEY = 'ujianku_settings_v1';
const HISTORY_KEY = 'ujianku_history_v1';
const ACTIVE_SESSION_KEY = 'ujianku_active_v1';

export const DEFAULT_SETTINGS: ExamSettings = {
  proctorPin: '1234',
  requirePinToUnlock: true,
  requirePinToLogout: true,
  alertSoundOnLock: true,
  schoolName: 'Mode Ujian Sekolah',
  pinCustomized: false,
};

export function loadSettings(): ExamSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<ExamSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      proctorPin:
        typeof parsed.proctorPin === 'string' && /^\d{4,6}$/.test(parsed.proctorPin)
          ? parsed.proctorPin
          : DEFAULT_SETTINGS.proctorPin,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: ExamSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadHistory(): ExamHistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function appendHistory(entry: ExamHistoryEntry): ExamHistoryEntry[] {
  const existing = loadHistory();
  const updated = [entry, ...existing].slice(0, 50);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
  return updated;
}

export function clearHistory(): void {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    // Ignore storage errors
  }
}

// Light obfuscation so active session storage does not expose plaintext exam URLs
function encodeOpaque(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i] ^ 0x5a);
  }
  return btoa(binary);
}

function decodeOpaque(encoded: string): string {
  const binary = atob(encoded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i) ^ 0x5a;
  }
  return new TextDecoder().decode(bytes);
}

export function saveActiveSession(session: ActiveExamSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(ACTIVE_SESSION_KEY);
      return;
    }
    localStorage.setItem(ACTIVE_SESSION_KEY, encodeOpaque(JSON.stringify(session)));
  } catch {
    // Ignore storage errors
  }
}

export function loadActiveSession(): ActiveExamSession | null {
  try {
    const raw = localStorage.getItem(ACTIVE_SESSION_KEY);
    if (!raw) return null;
    const decoded = decodeOpaque(raw);
    const parsed = JSON.parse(decoded) as ActiveExamSession;
    if (!parsed || typeof parsed.targetUrl !== 'string' || typeof parsed.id !== 'string') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
