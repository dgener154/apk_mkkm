import React, { useEffect, useState } from 'react';
import { Delete, ShieldCheck, X } from 'lucide-react';

interface PinPadModalProps {
  open: boolean;
  title: string;
  subtitle: string;
  expectedPin: string;
  showDefaultPinHint?: boolean;
  confirmLabel?: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export const PinPadModal: React.FC<PinPadModalProps> = ({
  open,
  title,
  subtitle,
  expectedPin,
  showDefaultPinHint = false,
  confirmLabel = 'Verifikasi PIN',
  onSuccess,
  onCancel,
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setPin('');
      setError(null);
    }
  }, [open]);

  if (!open) return null;

  const maxLen = Math.max(4, expectedPin.length);

  const handleDigit = (digit: string) => {
    setError(null);
    if (pin.length >= 6) return;
    const next = pin + digit;
    setPin(next);
    if (next.length === expectedPin.length) {
      if (next === expectedPin) {
        onSuccess();
      } else {
        setError('PIN salah. Minta bantuan pengawas ujian.');
        setTimeout(() => setPin(''), 320);
      }
    }
  };

  const handleBackspace = () => {
    setError(null);
    setPin((prev) => prev.slice(0, -1));
  };

  const handleManualSubmit = () => {
    if (pin === expectedPin) {
      onSuccess();
    } else {
      setError('PIN salah. Periksa kembali angka PIN.');
      setPin('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-modal-title"
    >
      <div className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
        <div className="w-10 h-1.5 bg-slate-200 rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700 shrink-0">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 id="pin-modal-title" className="text-base font-bold text-slate-900">
                {title}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Tutup dialog PIN"
            className="flex min-h-[44px] min-w-[44px] -mt-2 -mr-2 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* PIN Indicators */}
        <div className="mt-6 flex items-center justify-center gap-3" aria-label={`PIN terisi ${pin.length} dari ${maxLen} digit`}>
          {Array.from({ length: maxLen }).map((_, idx) => {
            const filled = idx < pin.length;
            return (
              <div
                key={idx}
                className={`h-3.5 w-3.5 rounded-full transition-all duration-150 ${
                  error
                    ? 'bg-red-500 scale-110'
                    : filled
                    ? 'bg-blue-700 scale-110'
                    : 'bg-slate-200'
                }`}
              />
            );
          })}
        </div>

        <div className="mt-3 min-h-[20px] text-center">
          {error ? (
            <p className="text-xs font-medium text-red-600">{error}</p>
          ) : showDefaultPinHint ? (
            <p className="text-xs text-slate-500">
              PIN bawaan perangkat: <span className="font-mono font-semibold text-slate-700 tabular-nums">1234</span>
            </p>
          ) : null}
        </div>

        {/* Tactile Numeric Keypad */}
        <div className="mt-4 grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => handleDigit(num)}
              className="min-h-[52px] rounded-xl bg-slate-100 font-mono text-xl font-semibold text-slate-900 tabular-nums transition-colors hover:bg-slate-200 active:bg-slate-300 active:scale-[0.97]"
            >
              {num}
            </button>
          ))}
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[52px] rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 active:bg-slate-200"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="min-h-[52px] rounded-xl bg-slate-100 font-mono text-xl font-semibold text-slate-900 tabular-nums transition-colors hover:bg-slate-200 active:bg-slate-300 active:scale-[0.97]"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Hapus digit terakhir"
            className="flex min-h-[52px] items-center justify-center rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 active:bg-slate-300"
          >
            <Delete className="h-5 w-5" />
          </button>
        </div>

        {expectedPin.length > 4 && (
          <button
            type="button"
            onClick={handleManualSubmit}
            className="mt-4 w-full min-h-[48px] rounded-xl bg-blue-700 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-800"
          >
            {confirmLabel}
          </button>
        )}
      </div>
    </div>
  );
};
