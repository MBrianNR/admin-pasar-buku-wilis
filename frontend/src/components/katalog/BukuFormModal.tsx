'use client';

import React, { useState, FormEvent, InputHTMLAttributes, SelectHTMLAttributes } from 'react';
import { useApp } from '@/hooks/useApp';
import { SPECIALIZATIONS } from '@/lib/data';
import { validateBukuInput } from '@/validators/bukuValidator';
import { ModalShell, CloseButton } from '@/components/common/modals/InfoModal';
import CloudFileUpload from '@/components/common/CloudFileUpload';
import { BukuItem } from '@/types';

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  className?: string;
}

function FormField({ label, error, className = '', ...inputProps }: FormFieldProps) {
  return (
    <div className={className}>
      <label className="lbl fl">{label}</label>
      <input {...inputProps} style={error ? { borderColor: 'var(--bad)' } : undefined} />
      {error && <small style={{ color: 'var(--bad)', fontSize: 11, display: 'block', marginTop: 2 }}>{error}</small>}
    </div>
  );
}

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: [string, string][];
  error?: string;
}

function SelectField({ label, options, error, ...selectProps }: SelectFieldProps) {
  return (
    <div className="h">
      <label className="lbl fl">{label}</label>
      <select {...selectProps} style={error ? { borderColor: 'var(--bad)' } : undefined}>
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
      {error && <small style={{ color: 'var(--bad)', fontSize: 11, display: 'block', marginTop: 2 }}>{error}</small>}
    </div>
  );
}

export interface BukuFormModalProps {
  buku?: BukuItem | null;
  onClose: () => void;
}

export function BukuFormModal({ buku, onClose }: BukuFormModalProps) {
  const { data, saveBuku } = useApp();
  const editing = Boolean(buku);
  const init = buku || {
    j: '',
    p: '',
    c: SPECIALIZATIONS[0],
    k: data.kios[0] ? data.kios[0].id : '',
    st: 1,
    harga: 0,
    cover: ''
  };

  const [f, setF] = useState({
    j: init.j,
    p: init.p,
    c: init.c,
    k: init.k,
    st: init.st,
    harga: String(init.harga ?? ''),
    cover: init.cover || '',
    cover_file_key: (init as BukuItem).cover_file_key || '',
    deskripsi: (init as BukuItem).deskripsi || '',
    penerbit: (init as BukuItem).penerbit || '',
    tahun_terbit: (init as BukuItem).tahun_terbit == null ? '' : String((init as BukuItem).tahun_terbit),
    kondisi_fisik: (init as BukuItem).kondisi_fisik || '',
    jumlah_halaman: (init as BukuItem).jumlah_halaman == null ? '' : String((init as BukuItem).jumlah_halaman),
    foto_tambahan_urls: (init as BukuItem).foto_tambahan_urls || [],
    foto_tambahan_file_keys: (init as BukuItem).foto_tambahan_file_keys || []
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string>('');

  const set = (name: string, value: any) => {
    setF(p => ({ ...p, [name]: value }));
    if (errors[name]) {
      setErrors(p => ({ ...p, [name]: '' }));
    }
  };

  const submit = (e?: FormEvent) => {
    if (e) e.preventDefault();

    // Validasi inputan data katalog buku
    const validation = validateBukuInput(f, { existingKiosList: data.kios });
    if (!validation.isValid) {
      setErrors(validation.errors);
      setGeneralError(validation.message);
      return;
    }

    setErrors({});
    setGeneralError('');

    saveBuku(
      {
        j: f.j.trim(),
        p: f.p.trim(),
        c: f.c,
        k: f.k,
        st: Math.max(0, parseInt(String(f.st), 10) || 0),
        harga: Number(f.harga),
        cover: f.cover || null,
        cover_file_key: f.cover_file_key || null,
        deskripsi: f.deskripsi.trim() || null,
        penerbit: f.penerbit.trim() || null,
        tahun_terbit: f.tahun_terbit ? Number(f.tahun_terbit) : null,
        kondisi_fisik: f.kondisi_fisik.trim() || null,
        jumlah_halaman: f.jumlah_halaman ? Number(f.jumlah_halaman) : null,
        foto_tambahan_urls: f.foto_tambahan_urls,
        foto_tambahan_file_keys: f.foto_tambahan_file_keys
      },
      buku ? buku.id : undefined
    );
  };

  return (
    <ModalShell onClose={onClose}>
      <div className="mh">
        <h3>{editing ? 'Edit Buku' : 'Tambah Buku'}</h3>
        <CloseButton onClose={onClose} />
      </div>

      <div className="mb" id="fm">
        <FormField
          label="Judul Buku *"
          value={f.j}
          onChange={e => set('j', e.target.value)}
          placeholder="Judul karya literatur"
          error={errors.j}
        />
        <FormField
          label="Penulis / Pengarang *"
          value={f.p}
          onChange={e => set('p', e.target.value)}
          placeholder="Nama penulis"
          error={errors.p}
        />
        <FormField label="Penerbit" value={f.penerbit} onChange={e => set('penerbit', e.target.value)} placeholder="Nama penerbit" error={errors.penerbit} />
        <FormField label="Tahun Terbit" type="number" min="0" max="3000" value={f.tahun_terbit} onChange={e => set('tahun_terbit', e.target.value)} placeholder="Contoh: 1980" error={errors.tahun_terbit} />
        <SelectField
          label="Kategori Spesialisasi"
          options={SPECIALIZATIONS.map(s => [s, s] as [string, string])}
          value={f.c}
          onChange={e => set('c', e.target.value)}
          error={errors.c}
        />
        <SelectField
          label="Kios Pemilik"
          options={data.kios.map(k => [k.id, `${k.id} · ${k.n}`] as [string, string])}
          value={f.k}
          onChange={e => set('k', e.target.value)}
          error={errors.k}
        />
        <FormField
          label="Stok Tersedia (Eksemplar)"
          className="h"
          type="number"
          min="0"
          value={f.st}
          onChange={e => set('st', e.target.value)}
          error={errors.st}
        />
        <FormField label="Kondisi Fisik" value={f.kondisi_fisik} onChange={e => set('kondisi_fisik', e.target.value)} placeholder="Contoh: Bekas baik / koleksi" />
        <FormField label="Jumlah Halaman" type="number" min="0" value={f.jumlah_halaman} onChange={e => set('jumlah_halaman', e.target.value)} placeholder="Contoh: 535" error={errors.jumlah_halaman} />
        <div>
          <label className="lbl fl">Harga Buku *</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontWeight: 700 }}>Rp</span>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={f.harga}
              onChange={e => set('harga', e.target.value.replace(/\D/g, ''))}
              placeholder="Contoh: 25000"
              style={errors.harga ? { borderColor: 'var(--bad)' } : undefined}
            />
          </div>
          {errors.harga && <small style={{ color: 'var(--bad)', fontSize: 11, display: 'block', marginTop: 2 }}>{errors.harga}</small>}
        </div>

        <div style={{ gridColumn: '1 / -1' }}>
          <label className="lbl fl">Foto Sampul & Fisik Buku (maks. 5 foto)</label>
          <p style={{ margin: '0 0 10px', color: 'var(--muted)', fontSize: 12 }}>Foto pertama menjadi sampul katalog. Unggah sampul depan, punggung, kondisi fisik, atau ISBN.</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
            {[0, 1, 2, 3, 4].map(index => {
              const isCover = index === 0;
              const urls = f.foto_tambahan_urls;
              const keys = f.foto_tambahan_file_keys;
              return <CloudFileUpload
                key={index}
                label={isCover ? 'Sampul utama' : `Foto tambahan ${index + 1}`}
                accept="image/png, image/jpeg, image/jpg, image/webp"
                maxSizeMB={5}
                entityType="buku_cover"
                value={isCover ? (f.cover || null) : (urls[index - 1] || null)}
                fileKey={isCover ? (f.cover_file_key || null) : (keys[index - 1] || null)}
                onChange={(fileKey, publicUrl) => {
                  if (isCover) {
                    set('cover_file_key', fileKey || '');
                    set('cover', publicUrl || '');
                    return;
                  }
                  const nextUrls = [...urls]; const nextKeys = [...keys];
                  if (publicUrl) { nextUrls[index - 1] = publicUrl; nextKeys[index - 1] = fileKey || ''; }
                  else { nextUrls.splice(index - 1, 1); nextKeys.splice(index - 1, 1); }
                  set('foto_tambahan_urls', nextUrls.filter(Boolean));
                  set('foto_tambahan_file_keys', nextKeys.filter(Boolean));
                }}
                helperText={isCover ? 'Sampul buku, JPG/PNG/WEBP, maksimal 5 MB' : 'Opsional, maksimal 5 MB'}
              />;
            })}
          </div>
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <label className="lbl fl" htmlFor="buku-deskripsi">Deskripsi Buku</label>
          <textarea id="buku-deskripsi" rows={5} value={f.deskripsi} onChange={e => set('deskripsi', e.target.value)} placeholder="Tuliskan deskripsi atau informasi singkat tentang buku" maxLength={5000} style={errors.deskripsi ? { borderColor: 'var(--bad)' } : undefined} />
          {errors.deskripsi && <small style={{ color: 'var(--bad)', fontSize: 11 }}>{errors.deskripsi}</small>}
        </div>

        {generalError && (
          <div className="er" id="er" style={{ display: 'block' }}>
            ⚠️ {generalError}
          </div>
        )}
      </div>

      <div className="mf">
        <button className="btn o" onClick={onClose}>
          Batal
        </button>
        <button className="btn" onClick={submit}>
          {editing ? 'Simpan Perubahan' : '+ Simpan Buku'}
        </button>
      </div>
    </ModalShell>
  );
}

export default BukuFormModal;

