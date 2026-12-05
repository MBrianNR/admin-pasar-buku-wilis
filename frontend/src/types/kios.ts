/**
 * Definisi tipe data dan konstanta domain Kios Pasar Buku Wilis
 */

export type KiosStatus = 'buka' | 'pending' | 'tutup';

export type KiosBlok = 'A' | 'B' | 'C' | string;

export interface KiosItem {
  id: string;
  n: string;
  o: string;
  wa: string;
  em?: string;
  sp: string[];
  s: KiosStatus;
  status_operasional?: 'buka' | 'tutup_sementara' | 'tutup';
  k: number;
  t: string;
  foto?: string;
  pengguna_id?: number | null;
  email_pemohon?: string | null;
  tahun_berdiri?: number | null;
  jam_operasional?: string | null;
  foto_toko_url?: string | null;
  dokumen_identitas_url?: string | null;
  dokumen_identitas_file_key?: string | null;
}

export const KIOS_STATUSES = {
  BUKA: 'buka' as const,
  PENDING: 'pending' as const,
  TUTUP: 'tutup' as const
};

export const KIOS_BLOCKS: string[] = ['A', 'B', 'C'];
