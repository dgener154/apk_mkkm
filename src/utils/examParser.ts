export interface ParsedExamPayload {
  ok: true;
  title: string;
  targetUrl: string;
  isDemoExam: boolean;
}

export interface ParsedExamError {
  ok: false;
  message: string;
}

export type ExamParseResult = ParsedExamPayload | ParsedExamError;

export const DEMO_EXAM_TOKEN = 'ujianku://simulasi';
const ENCRYPTED_PREFIX = 'UJIANKU1::';

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i] ^ 0x37);
  }
  return btoa(binary);
}

function base64ToUtf8(encoded: string): string {
  const binary = atob(encoded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i) ^ 0x37;
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Normalizes a safe HTTP/HTTPS exam URL (including Google Forms embedded parameter)
 * while rejecting javascript:, data:, or malformed URLs.
 */
export function normalizeSafeExamUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    if (/^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(candidate)) {
      candidate = `https://${candidate}`;
    } else {
      return null;
    }
  }

  try {
    const url = new URL(candidate);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return null;
    }

    // Optimize Google Forms links for seamless in-app iframe rendering
    if (
      url.hostname === 'docs.google.com' &&
      url.pathname.includes('/forms/') &&
      !url.searchParams.has('embedded')
    ) {
      url.searchParams.set('embedded', 'true');
    }

    return url.toString();
  } catch {
    return null;
  }
}

/**
 * Encodes an exam URL & title into an opaque UjianKu QR string so regular camera apps
 * cannot read the plaintext URL.
 */
export function encodeProtectedExamQR(title: string, rawUrl: string): string | null {
  const normalized = normalizeSafeExamUrl(rawUrl);
  if (!normalized) return null;
  const payload = JSON.stringify({
    t: title.trim() || 'Sesi Ujian Aktif',
    u: normalized,
  });
  return `${ENCRYPTED_PREFIX}${utf8ToBase64(payload)}`;
}

/**
 * Parses raw scanned QR or Barcode data into a safe exam session target.
 * Never returns raw URLs to display; only returns validated targetUrl for internal iframe loading.
 */
export function parseScannedCode(rawText: string): ExamParseResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { ok: false, message: 'Kode QR atau barcode kosong.' };
  }

  if (trimmed.toLowerCase() === DEMO_EXAM_TOKEN) {
    return {
      ok: true,
      title: 'Simulasi Ujian CBT',
      targetUrl: DEMO_EXAM_TOKEN,
      isDemoExam: true,
    };
  }

  // Handle obfuscated UjianKu QR payload
  if (trimmed.startsWith(ENCRYPTED_PREFIX)) {
    try {
      const jsonStr = base64ToUtf8(trimmed.slice(ENCRYPTED_PREFIX.length));
      const data = JSON.parse(jsonStr) as { t?: string; u?: string };
      if (data.u === DEMO_EXAM_TOKEN) {
        return {
          ok: true,
          title: (data.t || 'Simulasi Ujian CBT').slice(0, 60),
          targetUrl: DEMO_EXAM_TOKEN,
          isDemoExam: true,
        };
      }
      const safeUrl = data.u ? normalizeSafeExamUrl(data.u) : null;
      if (!safeUrl) {
        return { ok: false, message: 'Kode QR terenkripsi tidak memuat alamat ujian yang valid.' };
      }
      return {
        ok: true,
        title: (data.t || 'Sesi Ujian Aktif').slice(0, 60),
        targetUrl: safeUrl,
        isDemoExam: false,
      };
    } catch {
      return { ok: false, message: 'Format kode QR UjianKu tidak dapat dibaca.' };
    }
  }

  // Handle plain JSON QR payload {"t": "...", "u": "https://..."}
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const data = JSON.parse(trimmed) as { t?: string; title?: string; u?: string; url?: string };
      const urlCandidate = data.u || data.url;
      const safeUrl = urlCandidate ? normalizeSafeExamUrl(urlCandidate) : null;
      if (safeUrl) {
        return {
          ok: true,
          title: (data.t || data.title || 'Sesi Ujian Aktif').slice(0, 60),
          targetUrl: safeUrl,
          isDemoExam: false,
        };
      }
    } catch {
      // Fall through to standard URL parsing
    }
  }

  // Handle standard plain URL QR or Barcode
  const safeUrl = normalizeSafeExamUrl(trimmed);
  if (safeUrl) {
    return {
      ok: true,
      title: 'Sesi Ujian Aktif',
      targetUrl: safeUrl,
      isDemoExam: false,
    };
  }

  return {
    ok: false,
    message: 'Kode yang dipindai bukan tautan ujian yang valid. Minta kode QR resmi dari pengawas.',
  };
}
