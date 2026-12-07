'use client';

import React, { useEffect, useState } from 'react';
import { useApp } from '@/hooks/useApp';
import { BLOCK_FILTERS } from '@/lib/data';
import { kiosSedangBuka } from '@/lib/statusKios';
import DashboardHero from '@/components/dashboard/DashboardHero';
import DashboardStats from '@/components/dashboard/DashboardStats';
import DashboardTabs from '@/components/dashboard/DashboardTabs';
import KiosTable from '@/components/toko/KiosTable';
import { dashboardService } from '@/services/dashboardService';

export default function Dashboard() {
  const { data, filteredKios, block, changeBlock, openExport, goTo } = useApp();
  const [forumPostCount, setForumPostCount] = useState(0);

  useEffect(() => {
    let active = true;
    let loading = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const refreshForumCount = async () => {
      if (loading) return;
      if (document.visibilityState === 'visible') {
        loading = true;
        try {
          const summary = await dashboardService.getSummary();
          if (active) setForumPostCount(summary.forum?.total_postingan ?? 0);
        } catch (error) {
          console.warn('[Dashboard] Gagal memuat jumlah postingan forum.', error);
        } finally {
          loading = false;
        }
      }
      if (active) timer = setTimeout(refreshForumCount, 5000);
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        if (timer) clearTimeout(timer);
        void refreshForumCount();
      }
    };

    void refreshForumCount();
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const pending = data.kios.filter(k => k.s === 'pending').length;
  const total = data.kios.length - pending; // kios terdaftar (sudah diverifikasi)
  const active = data.kios.filter(kiosSedangBuka).length;
  const percent = total ? Math.round((active / total) * 100) : 0;

  // Kios yang menunggu verifikasi ditampilkan paling atas
  const sorted = [...filteredKios].sort((x, y) => ((y.s === 'pending' ? 1 : 0) - (x.s === 'pending' ? 1 : 0)));

  return (
    <>
      <DashboardHero
        nama={data.set.nama}
        head={data.set.head}
        desc={data.set.desc}
      />

      <DashboardStats
        active={active}
        total={total}
        percent={percent}
        bukuCount={data.buku.length}
        postCount={forumPostCount}
      />

      <DashboardTabs
        pendingCount={pending}
        onNavigate={goTo}
      />

      <section className="card">
        <div className="th">
          <div>
            <h3>Manajemen Status Kios Pasar Wilis</h3>
            <p>Kelola verifikasi kios baru, status operasional harian, dan kontak paguyuban pedagang.</p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <select value={block} onChange={e => changeBlock(e.target.value)} style={{ width: 'auto' }}>
              {BLOCK_FILTERS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <button className="btn o s" onClick={openExport}>
              Export Data
            </button>
          </div>
        </div>
        <KiosTable items={sorted} per={4} />
      </section>
    </>
  );
}

