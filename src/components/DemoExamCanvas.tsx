import React, { useState } from 'react';
import { CheckCircle2, RotateCcw } from 'lucide-react';

interface Question {
  id: number;
  prompt: string;
  options: string[];
  correct: number;
}

const SAMPLE_QUESTIONS: Question[] = [
  {
    id: 1,
    prompt: 'Jika 3x + 7 = 22, maka nilai dari 2x - 1 adalah...',
    options: ['7', '9', '11', '13'],
    correct: 1,
  },
  {
    id: 2,
    prompt: 'Proses perubahan wujud gas langsung menjadi padat disebut...',
    options: ['Menyublim', 'Mengembun', 'Mengkristal', 'Membeku'],
    correct: 2,
  },
  {
    id: 3,
    prompt: 'Dalam sistem komputer, perangkat lunak yang mengatur sumber daya perangkat keras disebut...',
    options: ['Sistem Operasi', 'Peramban Web', 'Basis Data', 'Pengolah Kata'],
    correct: 0,
  },
  {
    id: 4,
    prompt: 'Sebuah persegi panjang memiliki panjang 14 cm dan lebar 8 cm. Keliling persegi panjang tersebut adalah...',
    options: ['22 cm', '44 cm', '56 cm', '112 cm'],
    correct: 1,
  },
];

export const DemoExamCanvas: React.FC = () => {
  const [studentName, setStudentName] = useState('');
  const [studentClass, setStudentClass] = useState('');
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const answeredCount = Object.keys(answers).length;
  const correctCount = SAMPLE_QUESTIONS.filter((q) => answers[q.id] === q.correct).length;

  const handleSelect = (qId: number, optionIndex: number) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [qId]: optionIndex }));
  };

  const handleReset = () => {
    setAnswers({});
    setSubmitted(false);
  };

  return (
    <div className="h-full overflow-y-auto bg-slate-50 px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-2xl space-y-6 pb-12">
        <div className="rounded-2xl bg-white p-6 border border-slate-200">
          <p className="text-xs font-medium text-blue-700">Simulasi Lembar Ujian Lokal</p>
          <h2 className="mt-1 text-xl font-bold text-slate-900">
            Uji Coba Tampilan Ujian Siswa
          </h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Halaman ini menyimulasikan tampilan soal yang dibuka setelah siswa memindai kode QR.
            Perhatikan bahwa tautan ujian tidak terlihat di layar dan kunci layar otomatis aktif.
          </p>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="demo-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama Siswa
              </label>
              <input
                id="demo-name"
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                disabled={submitted}
                placeholder="Contoh: Ahmad Pratama"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none disabled:opacity-60"
              />
            </div>
            <div>
              <label htmlFor="demo-class" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Kelas / Nomor Peserta
              </label>
              <input
                id="demo-class"
                type="text"
                value={studentClass}
                onChange={(e) => setStudentClass(e.target.value)}
                disabled={submitted}
                placeholder="Contoh: XII IPA 2"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none disabled:opacity-60"
              />
            </div>
          </div>
        </div>

        {submitted ? (
          <div className="rounded-2xl bg-white p-6 border border-slate-200 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">Jawaban Simulasi Terkirim</h3>
            <p className="mt-1 text-sm text-slate-600">
              {studentName ? `Peserta: ${studentName}` : 'Peserta Simulasi'}
              {studentClass ? ` · ${studentClass}` : ''}
            </p>
            <p className="mt-4 font-mono text-3xl font-bold text-blue-700 tabular-nums">
              {Math.round((correctCount / SAMPLE_QUESTIONS.length) * 100)} / 100
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              Benar {correctCount} dari {SAMPLE_QUESTIONS.length} soal
            </p>
            <p className="mt-5 text-xs text-slate-500">
              Gunakan tombol <strong>Log Out</strong> di pojok kanan atas untuk keluar dari sesi ujian.
            </p>
            <button
              type="button"
              onClick={handleReset}
              className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Ulangi Simulasi</span>
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-4">
              {SAMPLE_QUESTIONS.map((q, index) => (
                <div key={q.id} className="rounded-2xl bg-white p-5 border border-slate-200">
                  <p className="text-xs font-medium text-slate-500 tabular-nums">
                    Soal {index + 1} dari {SAMPLE_QUESTIONS.length}
                  </p>
                  <p className="mt-2 text-sm sm:text-base font-semibold text-slate-900 leading-relaxed">
                    {q.prompt}
                  </p>
                  <div className="mt-4 space-y-2.5">
                    {q.options.map((opt, optIdx) => {
                      const selected = answers[q.id] === optIdx;
                      const letter = String.fromCharCode(65 + optIdx);
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handleSelect(q.id, optIdx)}
                          className={`flex w-full min-h-[48px] items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors ${
                            selected
                              ? 'border-blue-700 bg-blue-50 text-blue-950 font-semibold'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                              selected
                                ? 'bg-blue-700 text-white'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {letter}
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between gap-4 rounded-2xl bg-white p-4 border border-slate-200">
              <p className="text-xs font-medium text-slate-600 tabular-nums">
                Terjawab {answeredCount} dari {SAMPLE_QUESTIONS.length} soal
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(true)}
                className="min-h-[44px] rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 active:scale-[0.98]"
              >
                Kirim Jawaban
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
