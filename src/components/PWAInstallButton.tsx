import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-800 active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>Instal Aplikasi</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/55 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <div className="w-10 h-1.5 bg-slate-200 rounded-full mx-auto mb-4 sm:hidden" />
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700 shrink-0">
                  <Smartphone className="h-5 w-5" />
                </div>
                <div>
                  <h3 id="install-guide-title" className="text-base font-bold text-slate-900">
                    {isIOS ? 'Pasang di iPhone / iPad' : 'Pasang di HP Android'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Bisa dipasang di banyak perangkat tanpa file APK
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Tutup panduan instalasi"
                className="flex min-h-[44px] min-w-[44px] -mt-2 -mr-2 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-5 space-y-3 text-sm text-slate-700 leading-relaxed">
                <li className="flex gap-3">
                  <span className="font-mono font-semibold text-blue-700 tabular-nums">1.</span>
                  <span>Buka tautan aplikasi ini menggunakan browser <strong>Safari</strong>.</span>
                </li>
                <li className="flex gap-3">
                  <span className="font-mono font-semibold text-blue-700 tabular-nums">2.</span>
                  <span>Ketuk ikon <strong>Bagikan (Share)</strong> di bagian bawah layar.</span>
                </li>
                <li className="flex gap-3">
                  <span className="font-mono font-semibold text-blue-700 tabular-nums">3.</span>
                  <span>Pilih <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong>, lalu ketuk <strong>Tambah</strong>.</span>
                </li>
              </ol>
            ) : (
              <ol className="mt-5 space-y-3 text-sm text-slate-700 leading-relaxed">
                <li className="flex gap-3">
                  <span className="font-mono font-semibold text-blue-700 tabular-nums">1.</span>
                  <span>Buka tautan aplikasi ini langsung di <strong>Google Chrome</strong> Android (bukan di dalam pratinjau).</span>
                </li>
                <li className="flex gap-3">
                  <span className="font-mono font-semibold text-blue-700 tabular-nums">2.</span>
                  <span>Ketuk tombol <strong>Instal Aplikasi</strong> atau menu titik tiga (<strong>⋮</strong>) di pojok kanan atas Chrome.</span>
                </li>
                <li className="flex gap-3">
                  <span className="font-mono font-semibold text-blue-700 tabular-nums">3.</span>
                  <span>Pilih <strong>Instal aplikasi</strong> atau <strong>Tambahkan ke layar utama</strong>. Ikon UjianKu akan muncul seperti aplikasi Android biasa.</span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full min-h-[48px] rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
};
