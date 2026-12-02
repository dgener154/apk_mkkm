import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { AlertCircle, Camera, ImageUp, RefreshCw, ScanLine, StopCircle } from 'lucide-react';
import { parseScannedCode, type ParsedExamPayload } from '../utils/examParser';

interface QRScannerViewProps {
  onScanSuccess: (payload: ParsedExamPayload) => void;
}

const SUPPORTED_FORMATS = [
  Html5QrcodeSupportedFormats.QR_CODE,
  Html5QrcodeSupportedFormats.CODE_128,
  Html5QrcodeSupportedFormats.CODE_39,
  Html5QrcodeSupportedFormats.EAN_13,
  Html5QrcodeSupportedFormats.EAN_8,
  Html5QrcodeSupportedFormats.UPC_A,
  Html5QrcodeSupportedFormats.ITF,
  Html5QrcodeSupportedFormats.DATA_MATRIX,
];

export const QRScannerView: React.FC<QRScannerViewProps> = ({ onScanSuccess }) => {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const handlingScanRef = useRef(false);

  const [isScanning, setIsScanning] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const stopCamera = useCallback(async () => {
    const instance = scannerRef.current;
    if (instance) {
      try {
        if (instance.isScanning) {
          await instance.stop();
        }
        instance.clear();
      } catch {
        // Ignore cleanup errors when camera is already stopped
      }
      scannerRef.current = null;
    }
    setIsScanning(false);
    setIsStarting(false);
  }, []);

  useEffect(() => {
    return () => {
      void stopCamera();
    };
  }, [stopCamera]);

  const handleDecodedRaw = useCallback(
    async (decodedText: string) => {
      if (handlingScanRef.current) return;
      handlingScanRef.current = true;

      const parsed = parseScannedCode(decodedText);
      if (!parsed.ok) {
        setErrorMessage(parsed.message);
        setTimeout(() => {
          handlingScanRef.current = false;
        }, 1200);
        return;
      }

      setErrorMessage(null);
      await stopCamera();
      handlingScanRef.current = false;
      onScanSuccess(parsed);
    },
    [onScanSuccess, stopCamera]
  );

  const startCamera = useCallback(
    async (targetFacing: 'environment' | 'user' = facingMode) => {
      setErrorMessage(null);
      setIsStarting(true);
      handlingScanRef.current = false;

      await stopCamera();

      try {
        const html5QrCode = new Html5Qrcode('ujianku-qr-reader', {
          formatsToSupport: SUPPORTED_FORMATS,
          verbose: false,
        });
        scannerRef.current = html5QrCode;

        await html5QrCode.start(
          { facingMode: targetFacing },
          {
            fps: 12,
            qrbox: (viewfinderWidth, viewfinderHeight) => {
              const edge = Math.floor(Math.min(viewfinderWidth, viewfinderHeight) * 0.72);
              const size = Math.max(180, Math.min(edge, 280));
              return { width: size, height: size };
            },
            aspectRatio: 1,
          },
          (decodedText) => {
            void handleDecodedRaw(decodedText);
          },
          () => {
            // Frame scan miss is expected while aiming
          }
        );

        setIsScanning(true);
        setIsStarting(false);
      } catch (err) {
        setIsStarting(false);
        setIsScanning(false);
        const msg = err instanceof Error ? err.message.toLowerCase() : '';
        if (msg.includes('permission') || msg.includes('notallowed')) {
          setErrorMessage(
            'Izin kamera ditolak. Izinkan akses kamera di pengaturan browser, atau pilih gambar QR dari galeri.'
          );
        } else if (msg.includes('notfound') || msg.includes('overconstrained')) {
          setErrorMessage(
            'Kamera tidak ditemukan pada perangkat ini. Anda tetap bisa memindai dari gambar QR/barcode.'
          );
        } else {
          setErrorMessage(
            'Kamera gagal diaktifkan. Pastikan tidak sedang dipakai aplikasi lain, atau unggah gambar QR.'
          );
        }
      }
    },
    [facingMode, handleDecodedRaw, stopCamera]
  );

  const handleToggleFacing = () => {
    const next = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(next);
    if (isScanning) {
      void startCamera(next);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMessage(null);
    await stopCamera();

    try {
      const fileScanner = new Html5Qrcode('ujianku-file-reader', {
        formatsToSupport: SUPPORTED_FORMATS,
        verbose: false,
      });
      const decodedText = await fileScanner.scanFile(file, false);
      fileScanner.clear();
      await handleDecodedRaw(decodedText);
    } catch {
      setErrorMessage(
        'Kode QR atau barcode tidak terbaca dari gambar tersebut. Pastikan gambar tajam dan tidak terpotong.'
      );
    }
  };

  return (
    <div className="flex flex-col">
      {/* Scanner Viewport */}
      <div className="relative aspect-square w-full max-w-[420px] mx-auto overflow-hidden rounded-2xl bg-slate-900 border border-slate-200">
        <div id="ujianku-qr-reader" className="h-full w-full" />
        <div id="ujianku-file-reader" className="hidden" />

        {!isScanning && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-slate-900">
            <div className="relative flex h-36 w-36 items-center justify-center">
              {/* Crisp Viewfinder Brackets */}
              <span className="absolute top-0 left-0 h-8 w-8 border-t-4 border-l-4 border-blue-500 rounded-tl-xl" />
              <span className="absolute top-0 right-0 h-8 w-8 border-t-4 border-r-4 border-blue-500 rounded-tr-xl" />
              <span className="absolute bottom-0 left-0 h-8 w-8 border-b-4 border-l-4 border-blue-500 rounded-bl-xl" />
              <span className="absolute bottom-0 right-0 h-8 w-8 border-b-4 border-r-4 border-blue-500 rounded-br-xl" />
              <ScanLine className="h-12 w-12 text-slate-300" />
            </div>
            <p className="mt-5 text-sm font-semibold text-white">
              {isStarting ? 'Mengaktifkan kamera...' : 'Kamera siap memindai'}
            </p>
            <p className="mt-1.5 text-xs text-slate-400 max-w-[260px] leading-relaxed">
              Arahkan ke QR atau barcode ujian dari pengawas. Tautan ujian disembunyikan otomatis.
            </p>
          </div>
        )}

        {isScanning && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="relative h-[68%] w-[68%]">
              <span className="absolute top-0 left-0 h-7 w-7 border-t-4 border-l-4 border-white rounded-tl-lg" />
              <span className="absolute top-0 right-0 h-7 w-7 border-t-4 border-r-4 border-white rounded-tr-lg" />
              <span className="absolute bottom-0 left-0 h-7 w-7 border-b-4 border-l-4 border-white rounded-bl-lg" />
              <span className="absolute bottom-0 right-0 h-7 w-7 border-b-4 border-r-4 border-white rounded-br-lg" />
              <div className="absolute inset-x-2 top-2 bottom-2 overflow-hidden">
                <div className="h-0.5 w-full bg-blue-400 shadow-[0_0_12px_rgba(96,165,250,0.9)] animate-scan-beam" />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Error Message */}
      {errorMessage && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-700 leading-relaxed"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Primary Thumb-Reach Controls */}
      <div className="mt-5 flex flex-col gap-3">
        {!isScanning ? (
          <button
            type="button"
            disabled={isStarting}
            onClick={() => void startCamera(facingMode)}
            className="flex w-full min-h-[52px] items-center justify-center gap-2.5 rounded-xl bg-blue-700 px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 active:scale-[0.98] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            <Camera className="h-5 w-5 shrink-0" />
            <span>{isStarting ? 'Membuka Kamera...' : 'Mulai Scan QR / Barcode'}</span>
          </button>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleToggleFacing}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 active:scale-[0.98]"
            >
              <RefreshCw className="h-4 w-4 shrink-0" />
              <span>Ganti Kamera</span>
            </button>
            <button
              type="button"
              onClick={() => void stopCamera()}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800 active:scale-[0.98]"
            >
              <StopCircle className="h-4 w-4 shrink-0" />
              <span>Hentikan</span>
            </button>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileUpload}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98]"
        >
          <ImageUp className="h-4 w-4 shrink-0 text-slate-500" />
          <span>Pindai dari Gambar QR / Barcode</span>
        </button>
      </div>
    </div>
  );
};
