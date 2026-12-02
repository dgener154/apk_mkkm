export type AppTab = 'scan' | 'riwayat' | 'pengawas';

export interface ExamSettings {
  proctorPin: string;
  requirePinToUnlock: boolean;
  requirePinToLogout: boolean;
  alertSoundOnLock: boolean;
  schoolName: string;
  pinCustomized: boolean;
}

export interface LockEvent {
  timestamp: number;
  reason: string;
}

export interface ActiveExamSession {
  id: string;
  title: string;
  targetUrl: string;
  isDemoExam: boolean;
  startedAt: number;
  locked: boolean;
  lockReason: string | null;
  violationCount: number;
  lockEvents: LockEvent[];
}

export interface ExamHistoryEntry {
  id: string;
  title: string;
  startedAt: number;
  endedAt: number;
  durationSeconds: number;
  violationCount: number;
}
