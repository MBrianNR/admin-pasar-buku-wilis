'use client';

import React from 'react';
import Icon from '@/components/common/Icon';
import { waLink } from '@/lib/utils';
import { KiosItem } from '@/types';

export interface DenahDetailSideProps {
  kios?: KiosItem;
  slotId: string;
  onEdit: (kios: KiosItem) => void;
  onProfile: (slotId: string) => void;
  onNewKios: (kios: null, slotId: string) => void;
}

export default function DenahDetailSide({
  kios,
  slotId,
  onEdit,
  onProfile,
  onNewKios
}: DenahDetailSideProps) {
  const statusOperasional = kios?.status_operasional ?? (kios?.s === 'tutup' ? 'tutup_sementara' : 'buka');
  const statusToko = kios?.s === 'pending'
    ? 'Menunggu Verifikasi'
    : statusOperasional === 'tutup'
      ? 'Tutup'
      : statusOperasional === 'tutup_sementara'
        ? 'Tutup sementara'
        : 'Buka Sekarang';
  const kelasStatus = kios?.s === 'pending' ? 'wn' : statusOperasional === 'buka' ? 'ok' : 'bd';

  if (!slotId) {
    return (
      <aside className="card dt">
        <small style={{ color: 'var(--mut)' }}>
          Pilih petak kios pada denah untuk melihat informasi tokonya.
        </small>
      </aside>
    );
  }

  if (kios) {
    return (
      <aside className="card dt">
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <span className="tag b mono">Kios {kios.id}</span>
          <span className={`pill ${kelasStatus}`} style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
            {statusToko}
          </span>
        </div>
        <div className="denah-store-heading">
          <div className="denah-store-avatar">
            <Icon name="store" size={24} />
            {kios.foto_toko_url && (
              <img
                src={kios.foto_toko_url}
                alt={`Foto ${kios.n}`}
                onError={event => { event.currentTarget.style.display = 'none'; }}
              />
            )}
          </div>
          <div>
            <h3>{kios.n}</h3>
            <small style={{ color: 'var(--mut)' }}>Spesialis {kios.sp.join(', ') || '-'}</small>
          </div>
        </div>
        <div>
          <div className="lbl">Nama Pemilik / Penyewa</div>
          <div className="v">{kios.o}</div>
        </div>
        <div>
          <div className="lbl">Kontak WhatsApp</div>
          <div className="v mono">
            {kios.wa}{' '}
            {kios.wa && (
              <a
                className="pill ok"
                style={{ border: 0 }}
                target="_blank"
                rel="noopener noreferrer"
                href={waLink(kios.wa)}
              >
                Chat WA
              </a>
            )}
          </div>
        </div>
        <div className="row4" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <div className="box">
            <div className="lbl">Tahun Berdiri</div>
            <b>{kios.tahun_berdiri ?? 'Belum dicantumkan'}</b>
          </div>
          <div className="box">
            <div className="lbl">Jam Operasional</div>
            <b>{kios.jam_operasional || 'Belum dicantumkan'}</b>
          </div>
        </div>
        <div>
          <div className="lbl">Posisi Lorong Pasar</div>
          <div className="v">Lorong Tengah Blok {kios.id[0]}</div>
        </div>
        <div className="row4" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <div className="box">
            <div className="lbl">Total Katalog</div>
            <b style={{ color: 'var(--p)', fontSize: 17 }}>{kios.k.toLocaleString('id-ID')} Judul</b>
          </div>
          <div className="box">
            <div className="lbl">Status Verifikasi</div>
            <b style={{ color: kios.s === 'pending' ? 'var(--warn)' : 'var(--ok)' }}>
              {kios.s === 'pending' ? 'Menunggu' : '✓ Terdaftar'}
            </b>
          </div>
        </div>
        <div className="box" style={{ background: '#f0f9ff', borderColor: '#bae6fd' }}>
          <div className="lbl">Masa Izin Sewa Pemkot</div>
          Berlaku Aktif s/d Oktober 2026
          <div className="bar">
            <i></i>
          </div>
        </div>
        <button className="btn o w" onClick={() => onEdit(kios)}>
          Edit Penempatan Kios
        </button>
        <button className="btn w" onClick={() => onProfile(slotId)}>
          Lihat Profil Toko & Katalog
        </button>
      </aside>
    );
  }

  return (
    <aside className="card dt">
      <div>
        <span className="tag mono">Kios {slotId}</span>
        <span className="pill">Kosong</span>
      </div>
      <h3>Siap Dihuni</h3>
      <small style={{ color: 'var(--mut)' }}>Kios ini masih kosong dan tersedia untuk disewakan.</small>
      <button className="btn w" onClick={() => onNewKios(null, slotId)}>
        Tempatkan Kios Baru
      </button>
    </aside>
  );
}

