import { apiRequest } from './api';

export interface DashboardSummary {
  hero?: {
    nama_website?: string;
    headline?: string;
    deskripsi?: string;
  };
  kios?: {
    total?: number;
    aktif?: number;
    pending?: number;
    tutup?: number;
    persen_beroperasi?: number;
  };
  katalog?: { total_judul?: number };
  forum?: {
    perlu_moderasi?: number;
    total_postingan?: number;
  };
}

export const dashboardService = {
  /**
   * Ambil ringkasan statistik dashboard
   */
  async getSummary(): Promise<DashboardSummary> {
    return apiRequest<DashboardSummary>('/api/dashboard');
  }
};
