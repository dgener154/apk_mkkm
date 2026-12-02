import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Lock,
  LogOut,
  Maximize2,
  RotateCw,
  ShieldAlert,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import type { ActiveExamSession, ExamSettings } from '../types';
import { playLockAlertTone } from '../utils/sound';
import { DemoExamCanvas } from './DemoExamCanvas';
import { PinPadModal } from './PinPadModal';

interface ExamSessionViewProps {
  session: ActiveExamSession;
  settings: ExamSettings;
  onUpdateSession: (updater: (prev: ActiveExamSession) => ActiveExamSession) => void;
  onLogout: () => void;
}

function formatDuration(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

function formatClock(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export const ExamSessionView: React.FC<ExamSessionViewProps> = ({
  session,
  settings,
  onUpdateSession,
  onLogout,
}) => {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  const enteredFullscreenRef = useRef(false);
  const deliberateExitRef = useRef(false);

  const [elapsedSeconds, setElapsedSeconds] = useState(() =>
    Math.max(0, Math.floor((Date.now() - session.startedAt) / 1000))
  );
  const [iframeKey, setIframeKey] = useState(0);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [pinAction, setPinAction] = useState<'unlock' | 'logout' | null>(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showEmbedHelp, setShowEmbedHelp] = useState(false);

  const requestFullscreenSafe = useCallback(async () => {
    try {
      const el = document.documentElement;
      if (!document.fullscreenElement && el.requestFullscreen) {
        await el.requestFullscreen();
        enteredFullscreenRef.current = true;
        setIsFullscreen(true);
      }
    } catch {
      // Some mobile webviews or iframes restrict fullscreen API; continue safely
    }
  }, []);

  const exitFullscreenSafe = useCallback(async () => {
    deliberateExitRef.current = true;
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore exit errors
    }
    setIsFullscreen(false);
  }, []);

  const requestWakeLockSafe = useCallback(async () => {
    try {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
      };
      if (nav.wakeLock && !wakeLockRef.current) {
        wakeLockRef.current = await nav.wakeLock.request('screen');
      }
    } catch {
      // Wake lock unsupported or denied
    }
  }, []);

  const releaseWakeLockSafe = useCallback(async () => {
    try {
      if (wakeLockRef.current) {
        await wakeLockRef.current.release();
        wakeLockRef.current = null;
      }
    } catch {
      wakeLockRef.current = null;
    }
  }, []);

  const triggerScreenLock = useCallback(
    (reason: string, countAsViolation: boolean) => {
      if (countAsViolation && settings.alertSoundOnLock) {
        playLockAlertTone();
      }
      onUpdateSession((prev) => {
        if (prev.locked && prev.lockReason === reason) return prev;
        return {
          ...prev,
          locked: true,
          lockReason: reason,
          violationCount: countAsViolation ? prev.violationCount + 1 : prev.violationCount,
          lockEvents: [
            { timestamp: Date.now(), reason },
            ...prev.lockEvents,
          ].slice(0, 20),
        };
      });
    },
    [onUpdateSession, settings.alertSoundOnLock]
  );

  // Elapsed exam clock
  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - session.startedAt) / 1000)));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [session.startedAt]);

  // Initial fullscreen, wake lock, and back-button trap
  useEffect(() => {
    void requestFullscreenSafe();
    void requestWakeLockSafe();

    // Push a guard state to prevent accidental Android Back navigation
    window.history.pushState({ ujiankuLock: true }, '', window.location.href);

    const handlePopState = () => {
      window.history.pushState({ ujiankuLock: true }, '', window.location.href);
      triggerScreenLock('Tombol Kembali ditekan saat ujian berlangsung.', false);
    };

    const handleVisibilityChange = () => {
      if (document.hidden && !deliberateExitRef.current) {
        triggerScreenLock('Siswa terdeteksi berpindah aplikasi atau menutup layar.', true);
      }
    };

    const handleWindowBlur = () => {
      if (deliberateExitRef.current) return;
      // Ignore blur triggered when student taps inside the exam iframe
      window.setTimeout(() => {
        if (document.activeElement === iframeRef.current) return;
        if (!document.hasFocus()) {
          triggerScreenLock('Fokus layar berpindah ke luar aplikasi ujian.', true);
        }
      }, 150);
    };

    const handleFullscreenChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (!active && enteredFullscreenRef.current && !deliberateExitRef.current) {
        triggerScreenLock('Mode layar penuh dinonaktifkan sebelum ujian selesai.', true);
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (
        key === 'f12' ||
        ((e.ctrlKey || e.metaKey) && ['c', 'v', 'x', 'u', 'p', 's'].includes(key))
      ) {
        e.preventDefault();
      }
    };

    window.addEventListener('popstate', handlePopState);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('popstate', handlePopState);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('keydown', handleKeyDown);
      void releaseWakeLockSafe();
    };
  }, [releaseWakeLockSafe, requestFullscreenSafe, requestWakeLockSafe, triggerScreenLock]);

  const executeUnlock = useCallback(() => {
    setPinAction(null);
    onUpdateSession((prev) => ({
      ...prev,
      locked: false,
      lockReason: null,
    }));
    void requestFullscreenSafe();
    void requestWakeLockSafe();
  }, [onUpdateSession, requestFullscreenSafe, requestWakeLockSafe]);

  const handleUnlockPress = () => {
    if (settings.requirePinToUnlock) {
      setPinAction('unlock');
    } else {
      executeUnlock();
    }
  };

  const handleManualLockPress = () => {
    triggerScreenLock('Layar dikunci secara manual.', false);
  };

  const executeLogout = useCallback(async () => {
    setPinAction(null);
    setShowLogoutConfirm(false);
    await releaseWakeLockSafe();
    await exitFullscreenSafe();
    onLogout();
  }, [exitFullscreenSafe, onLogout, releaseWakeLockSafe]);

  const handleLogoutPress = () => {
    if (settings.requirePinToLogout) {
      setPinAction('logout');
    } else {
      setShowLogoutConfirm(true);
    }
  };

  const handleReloadExam = () => {
    setIframeLoaded(false);
    setIframeKey((k) => k + 1);
  };

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-slate-950 select-none">
      {/* Ultra-compact Exam Security Top Bar (52px — well within 15% mobile sticky cap) */}
      <header className="pt-safe flex h-[54px] shrink-0 items-center justify-between gap-2 bg-slate-900 px-3 sm:px-4 border-b border-slate-800 text-white">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-700 text-white">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold leading-tight text-white">
              {session.title}
            </p>
            <div className="flex items-center gap-2 text-[11px] text-slate-400">
              <span className="font-mono tabular-nums">{formatDuration(elapsedSeconds)}</span>
              {session.violationCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-amber-400 tabular-nums">
                    {session.violationCount} peringatan
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!session.isDemoExam && (
            <button
              type="button"
              onClick={handleReloadExam}
              title="Muat ulang halaman ujian"
              aria-label="Muat ulang halaman ujian"
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
            >
              <RotateCw className="h-4 w-4" />
            </button>
          )}

          {!isFullscreen && (
            <button
              type="button"
              onClick={() => void requestFullscreenSafe()}
              title="Aktifkan layar penuh"
              aria-label="Aktifkan layar penuh"
              className="hidden sm:flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={session.locked ? handleUnlockPress : handleManualLockPress}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              session.locked
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
            }`}
          >
            {session.locked ? (
              <>
                <Unlock className="h-3.5 w-3.5 shrink-0" />
                <span>Unlock Screen</span>
              </>
            ) : (
              <>
                <Lock className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden xs:inline sm:inline">Kunci</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleLogoutPress}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-700 whitespace-nowrap shrink-0"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            <span>Log Out</span>
          </button>
        </div>
      </header>

      {/* Main Exam Content Viewport (URL is strictly hidden from student) */}
      <main className="relative flex-1 bg-white overflow-hidden">
        {session.isDemoExam ? (
          <DemoExamCanvas />
        ) : (
          <>
            {!iframeLoaded && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-50 p-6 text-center">
                <div className="h-9 w-9 rounded-full border-3 border-slate-200 border-t-blue-700 animate-spin" />
                <p className="mt-4 text-sm font-semibold text-slate-900">
                  Memuat halaman ujian...
                </p>
                <p className="mt-1 text-xs text-slate-500 max-w-xs">
                  Tautan ujian dilindungi dan tidak ditampilkan demi keamanan pelaksanaan ujian.
                </p>
                <button
                  type="button"
                  onClick={() => setShowEmbedHelp((prev) => !prev)}
                  className="mt-5 text-xs font-medium text-blue-700 underline underline-offset-2"
                >
                  Halaman tidak muncul?
                </button>
                {showEmbedHelp && (
                  <p className="mt-2 max-w-sm rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-600 leading-relaxed">
                    Pastikan koneksi internet aktif dan situs ujian mengizinkan tampilan dalam bingkai aplikasi
                    (seperti Google Forms atau portal CBT sekolah). Gunakan tombol Muat Ulang di kanan atas untuk mencoba lagi.
                  </p>
                )}
              </div>
            )}
            <iframe
              key={iframeKey}
              ref={iframeRef}
              src={session.targetUrl}
              title={session.title}
              onLoad={() => setIframeLoaded(true)}
              sandbox="allow-forms allow-scripts allow-same-origin allow-popups-to-escape-sandbox"
              referrerPolicy="no-referrer"
              className="h-full w-full border-0 bg-white"
            />
          </>
        )}

        {/* Full-Screen Lock Curtain — Requires Unlock Screen */}
        {session.locked && (
          <div
            className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-slate-950/95 backdrop-blur-md p-6 text-center text-white"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="screen-locked-heading"
          >
            <div className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/15 text-red-400">
                <ShieldAlert className="h-7 w-7" />
              </div>

              <h2 id="screen-locked-heading" className="mt-4 text-xl font-bold text-white">
                Layar Ujian Terkunci
              </h2>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                {session.lockReason || 'Sesi ujian dikunci sementara untuk menjaga keamanan ujian.'}
              </p>

              <div className="mt-4 flex items-center justify-center gap-3 text-xs text-slate-400 border-t border-slate-800 pt-4">
                <span className="tabular-nums">
                  Peringatan: <strong className="text-white">{session.violationCount}</strong>
                </span>
                {session.lockEvents[0] && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatClock(session.lockEvents[0].timestamp)}
                    </span>
                  </>
                )}
              </div>

              <div className="mt-6 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={handleUnlockPress}
                  className="flex w-full min-h-[52px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700 active:scale-[0.98]"
                >
                  <Unlock className="h-4 w-4 shrink-0" />
                  <span>Unlock Screen</span>
                </button>

                <button
                  type="button"
                  onClick={handleLogoutPress}
                  className="flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-5 py-3 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-700"
                >
                  <LogOut className="h-4 w-4 shrink-0" />
                  <span>Log Out dari Ujian</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* PIN Verification Modal for Unlock Screen or Log Out */}
      <PinPadModal
        open={pinAction !== null}
        title={pinAction === 'unlock' ? 'Unlock Screen' : 'Konfirmasi Log Out'}
        subtitle={
          pinAction === 'unlock'
            ? 'Masukkan PIN pengawas untuk membuka kembali layar ujian.'
            : 'Masukkan PIN pengawas untuk mengakhiri sesi dan keluar dari ujian.'
        }
        expectedPin={settings.proctorPin}
        showDefaultPinHint={!settings.pinCustomized}
        confirmLabel={pinAction === 'unlock' ? 'Buka Kunci Layar' : 'Log Out Sekarang'}
        onSuccess={() => {
          if (pinAction === 'unlock') {
            executeUnlock();
          } else if (pinAction === 'logout') {
            void executeLogout();
          }
        }}
        onCancel={() => setPinAction(null)}
      />

      {/* Standard Confirmation Dialog for Log Out when PIN is disabled */}
      {showLogoutConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-confirm-title"
        >
          <div className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="w-10 h-1.5 bg-slate-200 rounded-full mx-auto mb-4 sm:hidden" />
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600 shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 id="logout-confirm-title" className="text-base font-bold text-slate-900">
                  Keluar dari Sesi Ujian?
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pastikan jawaban ujian sudah dikirim sebelum Log Out.
                </p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                className="min-h-[48px] rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Lanjut Ujian
              </button>
              <button
                type="button"
                onClick={() => void executeLogout()}
                className="min-h-[48px] rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white hover:bg-red-700"
              >
                Ya, Log Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
