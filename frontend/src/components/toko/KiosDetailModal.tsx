'use client';

import React from 'react';
import { useApp } from '@/hooks/useApp';
import { STATUS } from '@/lib/data';
import { statusTampil } from '@/lib/statusKios';
import { InfoModal } from '@/components/common/modals/InfoModal';

export interface KiosDetailModalProps {
  id: string;
  onClose: () => void;
}

export function KiosDetailModal({ id, onClose }: KiosDetailModalProps) {
  const { data } = useApp();
  const k = data.kios.find(x => x.id === id);
  if (!k) return null;

  return (
    <InfoModal title={k.n} onClose={onClose}>
      <p className="lbl">Blok &amp; Nomor</p>
      <p>{k.id}</p>
      <p className="lbl" style={{ marginTop: 8 }}>
        Pemilik
      </p>
      <p>{k.o}</p>
      <p className="lbl" style={{ marginTop: 8 }}>
        WhatsApp
      </p>
      <p className="mono">{k.wa}</p>
      {k.email_pemohon && <>
        <p className="lbl" style={{ marginTop: 8 }}>Email Akun Pengaju</p>
        <p>{k.email_pemohon}</p>
      </>}
      {k.tahun_berdiri != null && <>
        <p className="lbl" style={{ marginTop: 8 }}>Tahun Berdiri</p>
        <p>{k.tahun_berdiri}</p>
      </>}
      {k.jam_operasional && <>
        <p className="lbl" style={{ marginTop: 8 }}>Rencana Jam Operasional</p>
        <p>{k.jam_operasional}</p>
      </>}
      {k.dokumen_identitas_url && <>
        <p className="lbl" style={{ marginTop: 8 }}>Foto KTP / Kartu NIB</p>
        <a href={k.dokumen_identitas_url} target="_blank" rel="noreferrer" style={{ display: 'block', marginTop: 6 }}>
          <img
            src={k.dokumen_identitas_url}
            alt={`Dokumen identitas pengajuan ${k.n}`}
            loading="lazy"
            style={{ display: 'block', width: '100%', maxHeight: 320, objectFit: 'contain', objectPosition: 'left center', borderRadius: 10, background: '#f1f5f9', border: '1px solid #dbeafe' }}
          />
          <span style={{ display: 'inline-block', marginTop: 6 }}>Buka foto ukuran penuh</span>
        </a>
      </>}
      {!k.dokumen_identitas_url && k.pengguna_id && <>
        <p className="lbl" style={{ marginTop: 8 }}>Foto KTP / Kartu NIB</p>
        <p>Dokumen belum tersedia.</p>
      </>}
      <p className="lbl" style={{ marginTop: 8 }}>
        Spesialisasi
      </p>
      <p>{k.sp.join(', ') || '-'}</p>
      <p className="lbl" style={{ marginTop: 8 }}>
        Status
      </p>
      <p>
        {STATUS[statusTampil(k)]?.[1] || k.s} · {k.k.toLocaleString('id-ID')} judul · terdaftar {k.t}
      </p>
    </InfoModal>
  );
}

export default KiosDetailModal;

