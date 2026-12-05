import { KiosItem } from '@/types';

export type StatusTampil = 'buka' | 'pending' | 'tutup_sementara' | 'tutup';

/**
 * Satu sumber status kios untuk tabel, header, dan statistik.
 * `s` = status verifikasi, `status_operasional` = buka/tutup yang diatur pemilik kios.
 */
export const statusTampil = (kios: KiosItem): StatusTampil => {
  if (kios.s === 'pending') return 'pending';
  return kios.status_operasional ?? (kios.s === 'tutup' ? 'tutup_sementara' : 'buka');
};

export const kiosSedangBuka = (kios: KiosItem): boolean => statusTampil(kios) === 'buka';
