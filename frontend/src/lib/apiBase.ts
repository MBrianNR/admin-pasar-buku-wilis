/**
 * Penentu alamat backend Express.
 *
 * Masalah yang diselesaikan: dulu frontend memanggil `${NEXT_PUBLIC_API_URL}/api/...`
 * langsung dari browser. Kalau variabel itu salah isi (mis. diisi domain frontend
 * sendiri `https://admin-pasar-buku-wilis.vercel.app`), semua request menuju
 * `/api/...` milik Next.js yang tidak punya rute tersebut, dan halaman hanya
 * menampilkan "tidak dapat terhubung ke server" tanpa sebab yang jelas.
 *
 * Aturan sekarang:
 * 1. Tanpa NEXT_PUBLIC_API_URL -> base string kosong, artinya request ke
 *    origin sendiri (`/api/...`) lalu diteruskan oleh proxy Next.js
 *    (src/app/api/[...path]/route.ts) ke backend. Bebas CORS dan bebas
 *    masalah http/https campuran.
 * 2. NEXT_PUBLIC_API_URL berisi origin backend sungguhan -> dipakai langsung.
 * 3. NEXT_PUBLIC_API_URL berisi origin frontend sendiri (salah isi) ->
 *    dianggap tidak diatur, jadi tetap lewat proxy. Tidak ada lagi request
 *    yang nyasar ke domain frontend.
 *
 * Modul ini dipakai di browser maupun di server, jadi tidak boleh menyentuh
 * `localStorage` atau `next/headers`.
 */

/** Backend default saat ngoding di komputer sendiri (XAMPP/MySQL lokal). */
export const DEFAULT_LOCAL_BACKEND = 'http://localhost:5000';

/** Path proxy internal yang meneruskan request ke backend Express. */
export const PROXY_PREFIX = '/api';

/**
 * Rapikan URL backend: buang spasi, slash di akhir, dan sufiks `/api`
 * yang sering ikut tersalin dari dokumentasi (`.../api/`).
 */
export function normalizeBackendOrigin(value: string | undefined | null): string {
  let raw = (value ?? '').trim();
  if (!raw) return '';

  // Izinkan penulisan tanpa skema, mis. `localhost:5000`.
  if (!/^https?:\/\//i.test(raw)) raw = `http://${raw}`;

  raw = raw.replace(/\/+$/, '');
  raw = raw.replace(/\/api$/i, '');
  raw = raw.replace(/\/+$/, '');

  return raw;
}

/** True jika string berupa URL http/https yang valid. */
export function isValidBackendOrigin(origin: string): boolean {
  try {
    const url = new URL(origin);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

/** Ambil host:port tanpa protokol, untuk membandingkan dua origin. */
export function hostOf(url: string): string {
  try {
    return new URL(url).host.toLowerCase();
  } catch {
    return '';
  }
}

/** True jika kedua URL menunjuk host yang sama (domain frontend sendiri). */
export function isSameHost(a: string, b: string): boolean {
  const hostA = hostOf(a);
  const hostB = hostOf(b);
  return Boolean(hostA) && hostA === hostB;
}

/** Origin halaman yang sedang dibuka di browser, atau '' saat di server. */
export function currentBrowserOrigin(): string {
  if (typeof window === 'undefined') return '';
  return window.location.origin;
}

/**
 * Base URL yang dipakai browser untuk memanggil API.
 * String kosong berarti "origin sendiri", yaitu lewat proxy Next.js.
 */
export function resolveApiBaseUrl(envValue: string | undefined = process.env.NEXT_PUBLIC_API_URL): string {
  const origin = normalizeBackendOrigin(envValue);
  if (!origin || !isValidBackendOrigin(origin)) return '';

  const self = currentBrowserOrigin();
  if (self && isSameHost(self, origin)) return '';
  if (!self) {
    // Saat build/SSR: bandingkan juga dengan domain deployment yang diketahui.
    const deployment = normalizeBackendOrigin(process.env.NEXT_PUBLIC_SITE_URL ?? process.env.VERCEL_URL);
    if (deployment && isSameHost(deployment, origin)) return '';
  }

  return origin;
}

/**
 * Gabungkan base dengan path endpoint. Base kosong menghasilkan path relatif
 * (`/api/auth/login`) yang otomatis memakai origin halaman.
 */
export function buildApiUrl(base: string, endpoint: string): string {
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${base}${path}`;
}

/** True jika alamat yang dituju adalah proxy di origin sendiri. */
export function isProxiedUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith('/')) return true;
  const self = currentBrowserOrigin();
  return Boolean(self) && isSameHost(self, url);
}

/**
 * Pesan bantuan saat koneksi ke backend gagal. Membedakan dua penyebab:
 * proxy dipakai (backend belum diatur) atau URL backend langsung.
 */
export function describeConnectionFailure(url: string): string {
  if (isProxiedUrl(url)) {
    return (
      'Tidak dapat terhubung ke server backend. Proxy /api di aplikasi ini belum bisa menjangkau ' +
      'backend Express. Pastikan backend berjalan dan variabel BACKEND_URL (di Vercel: Settings → ' +
      'Environment Variables) berisi URL publik backend, lalu redeploy.'
    );
  }
  return `Tidak dapat terhubung ke server backend di ${url}. Pastikan backend berjalan dan mengizinkan origin ini (CORS_ORIGIN).`;
}
