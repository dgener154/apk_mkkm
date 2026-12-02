import React, { useState } from 'react';
import { Clock, ShieldAlert, ShieldCheck, Trash2 } from 'lucide-react';
import type { ExamHistoryEntry } from '../types';

interface HistoryViewProps {
  history: ExamHistoryEntry[];
  onClearHistory: () => void;
}

function formatDateTime(timestamp: number): string {
  return new Date(timestamp).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatMinutes(seconds: number): string {
  if (seconds < 60) return `${seconds} dtk`;
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  return rem > 0 ? `${mins} mnt ${rem} dtk` : `${mins} mnt`;
}

export const HistoryView: React.FC<HistoryViewProps> = ({ history, onClearHistory }) => {
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex items-center justify-between gap-4 mb-5">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Riwayat Ujian Lokal</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Catatan sesi tersimpan lokal di HP ini tanpa menyimpan alamat tautan ujian.
          </p>
        </div>

        {history.length > 0 && !confirmClear && (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Trash2 className="h-4 w-4 text-slate-500" />
            <span>Hapus Riwayat</span>
          </button>
        )}

        {confirmClear && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => {
                onClearHistory();
                setConfirmClear(false);
              }}
              className="min-h-[40px] rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
            >
              Konfirmasi Hapus
            </button>
          </div>
        )}
      </div>

      {history.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <Clock className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-sm font-semibold text-slate-900">
            Belum ada riwayat sesi ujian
          </h3>
          <p className="mt-1.5 text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
            Setiap kali siswa selesai ujian dan menekan tombol Log Out, catatan waktu dan
            jumlah peringatan layar akan muncul di sini.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
          {history.map((item) => {
            const cleanSession = item.violationCount === 0;
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-4 px-5 py-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      cleanSession
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {cleanSession ? (
                      <ShieldCheck className="h-5 w-5" />
                    ) : (
                      <ShieldAlert className="h-5 w-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {item.title}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                      <span className="tabular-nums">{formatDateTime(item.startedAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{formatMinutes(item.durationSeconds)}</span>
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p
                    className={`text-xs font-semibold tabular-nums ${
                      cleanSession ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {cleanSession ? 'Aman' : `${item.violationCount} peringatan`}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
