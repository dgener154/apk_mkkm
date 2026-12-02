import { useCallback, useEffect, useState } from 'react';
import {
  Clock,
  EyeOff,
  Lock,
  LogOut,
  Play,
  QrCode,
  Shield,
  Sliders,
} from 'lucide-react';
import { ExamSessionView } from './components/ExamSessionView';
import { HistoryView } from './components/HistoryView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ProctorPanel } from './components/ProctorPanel';
import { PWAInstallButton } from './components/PWAInstallButton';
import { QRScannerView } from './components/QRScannerView';
import type { ActiveExamSession, AppTab, ExamHistoryEntry, ExamSettings } from './types';
import { DEMO_EXAM_TOKEN, type ParsedExamPayload } from './utils/examParser';
import {
  appendHistory,
  clearHistory,
  loadActiveSession,
  loadHistory,
  loadSettings,
  saveActiveSession,
  saveSettings,
} from './utils/storage';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('scan');
  const [settings, setSettings] = useState<ExamSettings>(() => loadSettings());
  const [history, setHistory] = useState<ExamHistoryEntry[]>(() => loadHistory());
  const [activeSession, setActiveSession] = useState<ActiveExamSession | null>(() => {
    const restored = loadActiveSession();
    if (!restored) return null;
    // If restored after reload, immediately enforce locked screen for exam integrity
    return {
      ...restored,
      locked: true,
      lockReason: 'Aplikasi dimuat ulang saat ujian berlangsung. Buka kunci untuk melanjutkan.',
    };
  });

  useEffect(() => {
    saveActiveSession(activeSession);
  }, [activeSession]);

  const handleSaveSettings = useCallback((next: ExamSettings) => {
    setSettings(next);
    saveSettings(next);
  }, []);

  const startExamFromPayload = useCallback((payload: ParsedExamPayload) => {
    const newSession: ActiveExamSession = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: payload.title,
      targetUrl: payload.targetUrl,
      isDemoExam: payload.isDemoExam,
      startedAt: Date.now(),
      locked: false,
      lockReason: null,
      violationCount: 0,
      lockEvents: [],
    };
    setActiveSession(newSession);
  }, []);

  const handleStartLocalSimulation = () => {
    startExamFromPayload({
      ok: true,
      title: 'Simulasi Ujian CBT',
      targetUrl: DEMO_EXAM_TOKEN,
      isDemoExam: true,
    });
  };

  const handleUpdateSession = useCallback(
    (updater: (prev: ActiveExamSession) => ActiveExamSession) => {
      setActiveSession((prev) => (prev ? updater(prev) : null));
    },
    []
  );

  const handleLogoutExam = useCallback(() => {
    setActiveSession((current) => {
      if (current) {
        const endedAt = Date.now();
        const entry: ExamHistoryEntry = {
          id: current.id,
          title: current.title,
          startedAt: current.startedAt,
          endedAt,
          durationSeconds: Math.max(1, Math.floor((endedAt - current.startedAt) / 1000)),
          violationCount: current.violationCount,
        };
        setHistory(appendHistory(entry));
      }
      return null;
    });
    setActiveTab('scan');
  }, []);

  const handleClearHistory = useCallback(() => {
    clearHistory();
    setHistory([]);
  }, []);

  // Full-viewport locked exam experience hides all home navigation
  if (activeSession) {
    return (
      <>
        <ExamSessionView
          session={activeSession}
          settings={settings}
          onUpdateSession={handleUpdateSession}
          onLogout={handleLogoutExam}
        />
        <OfflineIndicator />
      </>
    );
  }

  return (
    <div className="min-h-dvh flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar: Clean 3-zone contract on desktop, compact 52px header on mobile */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('scan')}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            UjianKu
          </button>

          {/* Zone 2: Clean single-line text navigation links (Desktop) */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600" aria-label="Navigasi utama">
            <button
              type="button"
              onClick={() => setActiveTab('scan')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'scan'
                  ? 'text-blue-700 font-semibold border-b-2 border-blue-700'
                  : 'hover:text-slate-900'
              }`}
            >
              Scan Ujian
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('riwayat')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'riwayat'
                  ? 'text-blue-700 font-semibold border-b-2 border-blue-700'
                  : 'hover:text-slate-900'
              }`}
            >
              Riwayat
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('pengawas')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'pengawas'
                  ? 'text-blue-700 font-semibold border-b-2 border-blue-700'
                  : 'hover:text-slate-900'
              }`}
            >
              Pengawas
            </button>
          </nav>

          {/* Zone 3: Single primary action (PWA Install) */}
          <div className="flex items-center shrink-0">
            <PWAInstallButton />
          </div>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-24 md:pb-12 sm:px-6">
        {activeTab === 'scan' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Primary Focal Anchor: QR & Barcode Scanner */}
            <section className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
              <div className="mb-5">
                <p className="text-xs font-medium text-slate-500">
                  {settings.schoolName}
                </p>
                <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                  Pindai Kode QR untuk Mulai Ujian
                </h1>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-xl">
                  Akses ujian hanya dibuka melalui pemindaian QR atau barcode dari pengawas.
                  Setelah berhasil dipindai, tautan ujian disembunyikan dan layar langsung masuk
                  ke mode aman.
                </p>
              </div>

              <QRScannerView onScanSuccess={startExamFromPayload} />
            </section>

            {/* Secondary Context & Instant Simulation Panel */}
            <aside className="lg:col-span-5 space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="text-base font-bold text-slate-900">
                  Aturan Akses Ujian
                </h2>
                <div className="mt-4 divide-y divide-slate-100">
                  <div className="flex items-start gap-3.5 py-3.5 first:pt-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                      <EyeOff className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">Tautan Ujian Tersembunyi</p>
                      <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                        Siswa hanya melihat tampilan lembar soal tanpa bilah alamat atau tautan ujian.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5 py-3.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-800">
                      <Lock className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">Kunci Layar & Unlock Screen</p>
                      <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                        Berpindah aplikasi atau keluar layar penuh akan otomatis mengunci layar sampai
                        dibuka kembali melalui Unlock Screen.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5 py-3.5 last:pb-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                      <LogOut className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">Keluar Resmi via Log Out</p>
                      <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                        Gunakan tombol Log Out setelah selesai mengerjakan soal untuk mengakhiri
                        sesi dengan aman.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Instant Local Trial Card */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white">
                    <Shield className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      Uji Coba Alur Ujian di Perangkat Ini
                    </h2>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                      Ingin langsung menguji mode layar terkunci, Unlock Screen (PIN bawaan{' '}
                      <span className="font-mono font-semibold text-slate-800 tabular-nums">1234</span>),
                      dan tombol Log Out sebelum mencetak QR?
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleStartLocalSimulation}
                  className="mt-4 flex w-full min-h-[46px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-100 active:scale-[0.98]"
                >
                  <Play className="h-4 w-4 text-blue-700" />
                  <span>Coba Simulasi Ujian</span>
                </button>
              </div>
            </aside>
          </div>
        )}

        {activeTab === 'riwayat' && (
          <HistoryView history={history} onClearHistory={handleClearHistory} />
        )}

        {activeTab === 'pengawas' && (
          <ProctorPanel settings={settings} onSaveSettings={handleSaveSettings} />
        )}
      </main>

      {/* Mobile Fixed Bottom Tab Bar (64px — keeps total sticky chrome within mobile cap) */}
      <nav
        aria-label="Navigasi bawah"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md pb-safe"
      >
        <div className="grid h-16 grid-cols-3 items-center">
          <button
            type="button"
            onClick={() => setActiveTab('scan')}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'scan' ? 'text-blue-700' : 'text-slate-500'
            }`}
          >
            <QrCode className="h-5 w-5" />
            <span className="text-[11px] font-semibold tracking-tight">Scan Ujian</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('riwayat')}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'riwayat' ? 'text-blue-700' : 'text-slate-500'
            }`}
          >
            <Clock className="h-5 w-5" />
            <span className="text-[11px] font-semibold tracking-tight">Riwayat</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('pengawas')}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-1 transition-colors ${
              activeTab === 'pengawas' ? 'text-blue-700' : 'text-slate-500'
            }`}
          >
            <Sliders className="h-5 w-5" />
            <span className="text-[11px] font-semibold tracking-tight">Pengawas</span>
          </button>
        </div>
      </nav>

      <OfflineIndicator />
    </div>
  );
}
