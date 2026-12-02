import React, { useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Download,
  KeyRound,
  Lock,
  QrCode,
  Shield,
  Sliders,
} from 'lucide-react';
import type { ExamSettings } from '../types';
import {
  DEMO_EXAM_TOKEN,
  encodeProtectedExamQR,
  normalizeSafeExamUrl,
} from '../utils/examParser';
import { PinPadModal } from './PinPadModal';

interface ProctorPanelProps {
  settings: ExamSettings;
  onSaveSettings: (next: ExamSettings) => void;
}

export const ProctorPanel: React.FC<ProctorPanelProps> = ({
  settings,
  onSaveSettings,
}) => {
  const [authorized, setAuthorized] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);

  // QR Generator State
  const [examTitle, setExamTitle] = useState('');
  const [examUrl, setExamUrl] = useState('');
  const [protectUrlInQr, setProtectUrlInQr] = useState(true);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [qrCaption, setQrCaption] = useState<string>('');
  const [qrError, setQrError] = useState<string | null>(null);

  // Local Settings Form State
  const [schoolName, setSchoolName] = useState(settings.schoolName);
  const [newPin, setNewPin] = useState('');
  const [pinSavedNotice, setPinSavedNotice] = useState<string | null>(null);
  const [pinError, setPinError] = useState<string | null>(null);

  const generateQrImage = async (rawPayload: string, caption: string) => {
    try {
      const dataUrl = await QRCode.toDataURL(rawPayload, {
        width: 512,
        margin: 2,
        color: {
          dark: '#0F172A',
          light: '#FFFFFF',
        },
        errorCorrectionLevel: 'M',
      });
      setQrDataUrl(dataUrl);
      setQrCaption(caption);
      setQrError(null);
    } catch {
      setQrError('Gagal membuat gambar QR. Periksa kembali isian tautan.');
    }
  };

  const handleGenerateExamQr = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeSafeExamUrl(examUrl);
    if (!normalized) {
      setQrError('Masukkan alamat tautan ujian yang valid (diawali https://).');
      return;
    }
    const cleanTitle = examTitle.trim() || 'Sesi Ujian Aktif';
    const payload = protectUrlInQr
      ? encodeProtectedExamQR(cleanTitle, normalized)
      : normalized;
    if (!payload) {
      setQrError('Tautan ujian tidak valid.');
      return;
    }
    await generateQrImage(payload, cleanTitle);
  };

  const handleGenerateDemoQr = async () => {
    await generateQrImage(DEMO_EXAM_TOKEN, 'Simulasi Ujian CBT (Lokal)');
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    const safeFileName = (qrCaption || 'qr-ujian')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    link.href = qrDataUrl;
    link.download = `${safeFileName}.png`;
    link.click();
  };

  const handleUpdateToggle = (
    key: 'requirePinToUnlock' | 'requirePinToLogout' | 'alertSoundOnLock'
  ) => {
    onSaveSettings({
      ...settings,
      [key]: !settings[key],
    });
  };

  const handleSaveDeviceConfig = (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    setPinSavedNotice(null);

    let updatedPin = settings.proctorPin;
    let customized = settings.pinCustomized;

    if (newPin.trim().length > 0) {
      if (!/^\d{4,6}$/.test(newPin.trim())) {
        setPinError('PIN pengawas harus terdiri dari 4 sampai 6 angka.');
        return;
      }
      updatedPin = newPin.trim();
      customized = true;
    }

    onSaveSettings({
      ...settings,
      schoolName: schoolName.trim() || 'Mode Ujian Sekolah',
      proctorPin: updatedPin,
      pinCustomized: customized,
    });
    setNewPin('');
    setPinSavedNotice('Pengaturan lokal perangkat berhasil disimpan.');
    window.setTimeout(() => setPinSavedNotice(null), 3000);
  };

  if (!authorized) {
    return (
      <div className="mx-auto max-w-lg">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-900">
            <Lock className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-slate-900">
            Area Pengawas & Pembuat QR
          </h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Area ini digunakan guru atau pengawas untuk membuat kode QR ujian terenkripsi serta
            mengatur PIN Unlock Screen dan Log Out di perangkat ini.
          </p>

          {!settings.pinCustomized && (
            <p className="mt-4 text-xs text-slate-500">
              PIN bawaan awal: <span className="font-mono font-semibold text-slate-800 tabular-nums">1234</span> (segera ubah setelah masuk)
            </p>
          )}

          <button
            type="button"
            onClick={() => setShowPinModal(true)}
            className="mt-6 inline-flex w-full sm:w-auto min-h-[48px] items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-800 active:scale-[0.98]"
          >
            <KeyRound className="h-4 w-4" />
            <span>Buka dengan PIN Pengawas</span>
          </button>
        </div>

        <PinPadModal
          open={showPinModal}
          title="Masuk Mode Pengawas"
          subtitle="Masukkan PIN pengawas lokal pada perangkat ini."
          expectedPin={settings.proctorPin}
          showDefaultPinHint={!settings.pinCustomized}
          onSuccess={() => {
            setShowPinModal(false);
            setAuthorized(true);
          }}
          onCancel={() => setShowPinModal(false)}
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Column 1: Encrypted QR Generator */}
      <section className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700 shrink-0">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Pembuat QR Akses Ujian
              </h2>
              <p className="text-xs text-slate-500">
                Hasil QR dipindai siswa tanpa menampilkan tautan asli
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAuthorized(false)}
            className="min-h-[40px] rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            Kunci Area
          </button>
        </div>

        <form onSubmit={handleGenerateExamQr} className="mt-5 space-y-4">
          <div>
            <label htmlFor="proctor-title" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nama / Mata Pelajaran Ujian
            </label>
            <input
              id="proctor-title"
              type="text"
              value={examTitle}
              onChange={(e) => setExamTitle(e.target.value)}
              placeholder="Contoh: PAS Matematika Kelas XI"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="proctor-url" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Tautan Ujian (Google Forms / CBT)
            </label>
            <input
              id="proctor-url"
              type="url"
              value={examUrl}
              onChange={(e) => setExamUrl(e.target.value)}
              placeholder="https://docs.google.com/forms/d/e/.../viewform"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>

          <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 cursor-pointer">
            <input
              type="checkbox"
              checked={protectUrlInQr}
              onChange={(e) => setProtectUrlInQr(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
            />
            <span className="text-xs text-slate-700 leading-relaxed">
              <strong className="font-semibold text-slate-900">Sembunyikan tautan di dalam QR (format terenkripsi)</strong>
              <br />
              Jika dipindai kamera biasa, alamat ujian tidak bisa dibaca siswa dan hanya bisa dibuka lewat UjianKu.
            </span>
          </label>

          {qrError && (
            <p className="text-xs font-medium text-red-600">{qrError}</p>
          )}

          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <button
              type="submit"
              className="flex-1 min-h-[48px] rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800 active:scale-[0.98]"
            >
              Buat Kode QR Ujian
            </button>
            <button
              type="button"
              onClick={() => void handleGenerateDemoQr()}
              className="min-h-[48px] rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              QR Simulasi Lokal
            </button>
          </div>
        </form>

        {qrDataUrl && (
          <div className="mt-6 border-t border-slate-100 pt-6 flex flex-col sm:flex-row items-center gap-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-3 shrink-0">
              <img
                src={qrDataUrl}
                alt={`Kode QR untuk ${qrCaption}`}
                className="h-44 w-44 object-contain"
              />
            </div>
            <div className="text-center sm:text-left">
              <p className="text-xs font-medium text-slate-500">QR Siap Dipindai Siswa</p>
              <h3 className="mt-1 text-base font-bold text-slate-900">{qrCaption}</h3>
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                Tampilkan QR ini di proyektor kelas atau unduh untuk dicetak. Tautan ujian tidak
                akan terlihat di HP siswa.
              </p>
              <button
                type="button"
                onClick={handleDownloadQr}
                className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Download className="h-4 w-4" />
                <span>Unduh Gambar QR (PNG)</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Column 2: Local Device Security Settings */}
      <section className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-900 shrink-0">
            <Sliders className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Aturan Keamanan HP Ini
            </h2>
            <p className="text-xs text-slate-500">
              Tersimpan lokal khusus di perangkat ini
            </p>
          </div>
        </div>

        <div className="mt-5 divide-y divide-slate-100">
          <div className="flex items-center justify-between gap-4 py-3.5">
            <div>
              <p className="text-sm font-semibold text-slate-900">Wajib PIN untuk Unlock Screen</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Saat layar terkunci, pengawas memasukkan PIN untuk melanjutkan.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.requirePinToUnlock}
              onClick={() => handleUpdateToggle('requirePinToUnlock')}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                settings.requirePinToUnlock ? 'bg-blue-700' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                  settings.requirePinToUnlock ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 py-3.5">
            <div>
              <p className="text-sm font-semibold text-slate-900">Wajib PIN untuk Log Out</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Mencegah siswa keluar dari ujian tanpa izin pengawas.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.requirePinToLogout}
              onClick={() => handleUpdateToggle('requirePinToLogout')}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                settings.requirePinToLogout ? 'bg-blue-700' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                  settings.requirePinToLogout ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 py-3.5">
            <div>
              <p className="text-sm font-semibold text-slate-900">Bunyi Peringatan Pelanggaran</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Bunyikan nada peringatan saat siswa mencoba berpindah aplikasi.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.alertSoundOnLock}
              onClick={() => handleUpdateToggle('alertSoundOnLock')}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                settings.alertSoundOnLock ? 'bg-blue-700' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                  settings.alertSoundOnLock ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>

        <form onSubmit={handleSaveDeviceConfig} className="mt-5 space-y-4 border-t border-slate-100 pt-5">
          <div>
            <label htmlFor="school-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nama Sekolah / Instansi
            </label>
            <input
              id="school-name"
              type="text"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              placeholder="Contoh: SMA Negeri 1 Harapan"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="new-pin" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Ubah PIN Pengawas (4–6 angka)
            </label>
            <input
              id="new-pin"
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
              placeholder="Kosongkan jika tidak ingin mengubah"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm tracking-widest text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>

          {pinError && <p className="text-xs font-medium text-red-600">{pinError}</p>}
          {pinSavedNotice && (
            <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <Check className="h-4 w-4 shrink-0" />
              <span>{pinSavedNotice}</span>
            </p>
          )}

          <button
            type="submit"
            className="flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-800 active:scale-[0.98]"
          >
            <Shield className="h-4 w-4" />
            <span>Simpan Pengaturan Lokal</span>
          </button>
        </form>
      </section>
    </div>
  );
};
