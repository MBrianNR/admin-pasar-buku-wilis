/**
 * Penentu alamat backend Express dari sisi server (route handler Next.js).
 * Hanya boleh diimpor oleh kode server: memakai process.env runtime Vercel.
 *
 * Urutan prioritas:
 * 1. BACKEND_URL          -> sengaja tidak berawalan NEXT_PUBLIC_ supaya tidak
 *                            ikut terkirim ke browser.
 * 2. NEXT_PUBLIC_API_URL  -> dipakai kalau sudah berisi backend sungguhan.
 * 3. http://localhost:5000 saat ngoding lokal.
 */

import {
  DEFAULT_LOCAL_BACKEND,
  isValidBackendOrigin,
  isSameHost,
  normalizeBackendOrigin,
} from '@/lib/apiBase';

/** Konfigurasi backend salah / belum diatur. Ditampilkan sebagai 503 yang jelas. */
export class BackendConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackendConfigError';
  }
}

const isVercel = (): boolean => Boolean(process.env.VERCEL);

/** Domain deployment ini sendiri, untuk mendeteksi env yang salah isi. */
const ownHosts = (): string[] =>
  [process.env.VERCEL_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL, process.env.NEXT_PUBLIC_SITE_URL]
    .map((value) => normalizeBackendOrigin(value))
    .filter((value) => value.length > 0);

/** Nilai env mentah yang sedang dipakai, beserta sumbernya (untuk diagnosa). */
export function backendEnvSource(): { value: string; source: 'BACKEND_URL' | 'NEXT_PUBLIC_API_URL' | 'default' } {
  const explicit = normalizeBackendOrigin(process.env.BACKEND_URL);
  if (explicit) return { value: explicit, source: 'BACKEND_URL' };

  const publicValue = normalizeBackendOrigin(process.env.NEXT_PUBLIC_API_URL);
  if (publicValue) return { value: publicValue, source: 'NEXT_PUBLIC_API_URL' };

  return { value: DEFAULT_LOCAL_BACKEND, source: 'default' };
}

/**
 * Origin backend yang absolut dan siap di-fetch dari server.
 * Melempar BackendConfigError kalau isinya tidak masuk akal, supaya pengguna
 * melihat penyebabnya, bukan error 404/500 yang membingungkan.
 */
export function getBackendOrigin(): string {
  const { value, source } = backendEnvSource();

  if (!isValidBackendOrigin(value)) {
    throw new BackendConfigError(
      `Alamat backend tidak valid: "${value}". Isi BACKEND_URL dengan URL lengkap, mis. https://api.contoh.com.`,
    );
  }

  if (ownHosts().some((own) => isSameHost(own, value))) {
    throw new BackendConfigError(
      `Variabel ${source} berisi domain frontend sendiri (${value}). Isi BACKEND_URL dengan URL publik ` +
        'backend Express, bukan domain aplikasi ini. Kalau backend berjalan di komputer sendiri, ' +
        'deploy dulu (Railway/Render/Fly.io) atau pakai tunnel seperti ngrok.',
    );
  }

  return value;
}

/** Origin backend untuk diagnosa; tidak melempar error. */
export function peekBackendOrigin(): { origin: string; source: string; problem: string | null } {
  const { value, source } = backendEnvSource();
  try {
    return { origin: getBackendOrigin(), source, problem: null };
  } catch (error) {
    return { origin: value, source, problem: error instanceof Error ? error.message : 'Konfigurasi tidak valid.' };
  }
}

/** True jika aplikasi berjalan di Vercel (produksi). */
export const runsOnVercel = isVercel;

/** Bangun URL tujuan proxy dari path + query yang masuk. */
export function buildBackendUrl(origin: string, path: string[], search: string): string {
  const suffix = path.map((segment) => encodeURIComponent(segment)).join('/');
  return `${origin}/api/${suffix}${search}`;
}
