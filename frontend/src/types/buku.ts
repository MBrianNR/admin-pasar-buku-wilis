/**
 * Definisi tipe data dan konstanta domain Katalog Buku
 */

export interface BukuItem {
  id: number;
  j: string;
  p: string;
  c: string;
  k: string;
  st: number;
  harga?: number;
  cover?: string | null;
  cover_file_key?: string | null;
  cover_url?: string | null;
  deskripsi?: string | null;
  penerbit?: string | null;
  tahun_terbit?: number | null;
  kondisi_fisik?: string | null;
  jumlah_halaman?: number | null;
  foto_tambahan_urls?: string[];
  foto_tambahan_file_keys?: string[];
}

export const BUKU_CATEGORIES: string[] = [
  'Buku Pelajaran',
  'Novel & Sastra',
  'Buku Kuliah & Referensi Akademik',
  'Kamus & Bahasa',
  'Komik',
  'Agama & Kitab',
  'Majalah',
  'Buku Langka & Antik'
];
