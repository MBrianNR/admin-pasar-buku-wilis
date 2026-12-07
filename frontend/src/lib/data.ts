// Data awal, konstanta, dan penyimpanan localStorage

import { AppState, KiosItem } from '@/types';

export const KEY = 'pbw-admin-v1';

export const SPECIALIZATIONS: string[] = [
  'Buku Pelajaran',
  'Novel & Sastra',
  'Buku Kuliah & Referensi Akademik',
  'Kamus & Bahasa',
  'Komik',
  'Agama & Kitab',
  'Majalah',
  'Buku Langka & Antik'
];

export interface MenuItem {
  path: string;
  icon: string;
  label: string;
}

export const MENU: MenuItem[] = [
  { path: 'dashboard', icon: 'grid', label: 'Dashboard' },
  { path: 'toko', icon: 'store', label: 'Toko & Kios Wilis' },
  { path: 'katalog', icon: 'book', label: 'Katalog Buku' },
  { path: 'denah', icon: 'map', label: 'Denah Pasar Wilis' },
  { path: 'moderasi', icon: 'chat', label: 'Forum Diskusi' },
  { path: 'pengaturan', icon: 'gear', label: 'Pengaturan' }
];

export const ROUTES: string[] = MENU.map(m => m.path);

export interface PageHeaderConfig {
  title: string;
  search?: string;
  button?: string;
  action?: string;
}

// title, placeholder pencarian, label tombol, dan nama aksi tombol di header
export const PAGE_HEADERS: Record<string, PageHeaderConfig> = {
  dashboard: { title: 'Dashboard', search: 'Cari kios, pemilik... (Ctrl+K)' },
  toko: {
    title: 'Toko & Kios Wilis',
    search: 'Cari nama kios, nomor, pemilik...',
    button: '+ Tambah Kios Baru',
    action: 'newKios'
  },
  katalog: {
    title: 'Katalog Buku',
    search: 'Cari judul, penulis, kios...',
    button: '+ Tambah Buku',
    action: 'newBuku'
  },
  denah: { title: 'Denah Pasar Wilis', button: 'Update Denah', action: 'updateDenah' },
  moderasi: { title: 'Forum Diskusi' },
  pengaturan: { title: 'Pengaturan' }
};

export const STATUS: Record<string, [string, string]> = {
  buka: ['ok', 'Buka'],
  pending: ['wn', 'Pending Verifikasi'],
  tutup_sementara: ['bd', 'Tutup Sementara'],
  tutup: ['bd', 'Tutup']
};

export const STATUS_FILTERS: [string, string][] = [
  ['all', 'Semua Kios'],
  ['buka', 'Buka'],
  ['pending', 'Pending Verifikasi'],
  ['tutup', 'Tutup / Tutup Sementara']
];

export const BLOCK_FILTERS: [string, string][] = [
  ['all', 'Semua Blok (A, B, C)'],
  ['A', 'Blok A'],
  ['B', 'Blok B'],
  ['C', 'Blok C']
];

export const BLOCK_OPTIONS: [string, string][] = [
  ['A', 'Blok A (Utara)'],
  ['B', 'Blok B (Tengah)'],
  ['C', 'Blok C (Selatan)']
];

export const MAP_LABEL: Record<string, string> = {
  A: 'Blok A (Sisi Timur Jl. Simpang Wilis)',
  B: 'Blok B (Area Tengah)',
  C: 'Blok C (Sisi Selatan)'
};

export const seed = (): AppState => ({
  kios: [],
  buku: [],
  post: [],
  set: {
    nama: 'Pasar Buku Wilis - Malang',
    head: 'Temukan Harta Karun Pustaka Nusantara',
    desc: 'Pusat pantauan terpusat untuk 60+ kios buku antik, katalog literatur langka, denah lorong tematik, dan interaksi komunitas pembaca di Kota Malang.',
    wa: '+62 812-3456-7890',
    em: 'info@pasarbukuwilis.id'
  },
  done: 0,
  upd: ''
});

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved) {
        const nomorDummy = new Set(['A-01', 'A-02', 'A-03', 'A-04', 'B-01', 'B-02', 'B-03', 'B-04']);
        const namaDummy: Record<string, string> = {
          'C-03': 'Kios Wilis Antik 80',
          'A-12': 'Kios Pustaka Lawas',
          'B-07': 'Kios Sahabat Buku',
          'B-19': 'Kios Hikmah Pustaka',
        };
        const kiosBersih = Array.isArray(saved.kios)
          ? saved.kios.filter((k: KiosItem) => !nomorDummy.has(k.id) && namaDummy[k.id] !== k.n)
          : [];
        const kiosDummyTersimpan = new Set(
          (Array.isArray(saved.kios) ? saved.kios : [])
            .filter((k: KiosItem) => namaDummy[k.id] === k.n)
            .map((k: KiosItem) => k.id)
        );
        const cleaned = {
          ...saved,
          post: [],
          kios: kiosBersih,
          buku: Array.isArray(saved.buku)
            ? saved.buku.filter((b: { k?: string }) => !nomorDummy.has(b.k ?? '') && !kiosDummyTersimpan.has(b.k ?? ''))
            : [],
        };
        localStorage.setItem(KEY, JSON.stringify(cleaned));
        return cleaned;
      }
    }
  } catch {
    /* abaikan: pakai data awal */
  }
  return seed();
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* abaikan: penyimpanan penuh / diblokir */
  }
}

