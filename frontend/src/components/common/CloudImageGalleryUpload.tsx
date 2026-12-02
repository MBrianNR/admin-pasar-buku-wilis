'use client';

import React, { ChangeEvent, DragEvent, useRef, useState } from 'react';
import { useDirectUpload } from '@/hooks/useDirectUpload';

interface CloudImageGalleryUploadProps {
  label: string;
  urls: string[];
  fileKeys: string[];
  maxFiles?: number;
  maxSizeMB?: number;
  onChange: (urls: string[], fileKeys: string[]) => void;
}

const ACCEPTED_MIME = ['image/jpeg', 'image/png', 'image/webp'];
const ACCEPTED_EXT = ['jpg', 'jpeg', 'png', 'webp'];

export default function CloudImageGalleryUpload({
  label,
  urls,
  fileKeys,
  maxFiles = 5,
  maxSizeMB = 5,
  onChange,
}: CloudImageGalleryUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [currentFile, setCurrentFile] = useState(0);
  const { uploadFile, abortUpload, isUploading, progress } = useDirectUpload();

  const addFiles = async (files: File[]) => {
    setUploadError('');
    const remaining = maxFiles - urls.length;
    if (files.length > remaining) {
      setUploadError(`Maksimal ${maxFiles} foto. Slot tersisa ${Math.max(remaining, 0)}.`);
      return;
    }
    const invalid = files.find(file => {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      return (!ACCEPTED_MIME.includes(file.type) && !ACCEPTED_EXT.includes(ext)) || file.size > maxSizeMB * 1024 * 1024;
    });
    if (invalid) {
      const ext = invalid.name.split('.').pop()?.toLowerCase() || '';
      setUploadError(
        !ACCEPTED_MIME.includes(invalid.type) && !ACCEPTED_EXT.includes(ext)
          ? 'Format foto harus JPG, JPEG, PNG, atau WEBP.'
          : `Ukuran setiap foto maksimal ${maxSizeMB} MB.`,
      );
      return;
    }

    const nextUrls = [...urls];
    const nextKeys = [...fileKeys];
    for (let index = 0; index < files.length; index += 1) {
      setCurrentFile(index + 1);
      try {
        const uploaded = await uploadFile(files[index], 'buku_cover');
        nextUrls.push(uploaded.publicUrl);
        nextKeys.push(uploaded.fileKey);
        onChange([...nextUrls], [...nextKeys]);
      } catch (error) {
        setUploadError(error instanceof Error ? error.message : 'Foto gagal diunggah.');
        break;
      }
    }
    setCurrentFile(0);
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleFiles = (event: ChangeEvent<HTMLInputElement>) => {
    void addFiles(Array.from(event.target.files || []));
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    void addFiles(Array.from(event.dataTransfer.files));
  };

  const removePhoto = (index: number) => {
    const nextUrls = [...urls];
    const nextKeys = [...fileKeys];
    nextUrls.splice(index, 1);
    nextKeys.splice(index, 1);
    onChange(nextUrls, nextKeys);
  };

  return (
    <div className="file-upload-wrap">
      <label className="lbl fl">{label} (maks. {maxFiles} foto)</label>
      <p style={{ margin: '0 0 4px', color: 'var(--muted)', fontSize: 12 }}>
        Foto pertama menjadi sampul katalog. Pilih beberapa foto sekaligus; tiap foto maksimal {maxSizeMB} MB.
      </p>
      <div
        className={`file-dropzone ${dragging ? 'dragging' : ''} ${uploadError ? 'has-error' : ''}`}
        onDragOver={event => { event.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => !isUploading && urls.length < maxFiles && inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={event => {
          if ((event.key === 'Enter' || event.key === ' ') && !isUploading && urls.length < maxFiles) {
            event.preventDefault();
            inputRef.current?.click();
          }
        }}
        style={{ opacity: urls.length >= maxFiles ? 0.65 : 1, cursor: urls.length >= maxFiles ? 'default' : 'pointer' }}
      >
        <div className="file-upload-icon" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
        </div>
        <div className="file-upload-text">
          <span>{isUploading ? `Mengunggah foto ${currentFile}... ` : 'Tarik foto ke sini, atau '}</span>
          {!isUploading && <b>{urls.length >= maxFiles ? 'Maksimal foto tercapai' : 'Pilih Foto'}</b>}
        </div>
        <div className="file-upload-limit">JPG, JPEG, PNG, WEBP • {urls.length}/{maxFiles} foto • maks. {maxSizeMB} MB/foto</div>
      </div>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" multiple hidden onChange={handleFiles} />

      {isUploading && (
        <div className="file-upload-progress-wrap">
          <div className="file-progress-header">
            <span>Foto {currentFile} dari antrean ({progress.percentage}%)</span>
            <button type="button" className="file-progress-cancel-btn" onClick={abortUpload}>Batal</button>
          </div>
          <div className="file-progress-track"><div className="file-progress-fill" style={{ width: `${progress.percentage}%` }} /></div>
        </div>
      )}

      {urls.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))', gap: 10 }}>
          {urls.map((url, index) => (
            <div key={`${fileKeys[index] || url}-${index}`} style={{ position: 'relative' }}>
              <img src={url} alt={`Foto buku ${index + 1}`} style={{ width: '100%', height: 110, objectFit: 'cover', borderRadius: 9, border: '1px solid var(--line)', background: '#fff' }} />
              <span style={{ display: 'block', fontSize: 11, color: 'var(--muted)', marginTop: 3 }}>{index === 0 ? 'Sampul utama' : `Foto ${index + 1}`}</span>
              <button type="button" className="file-remove-btn" disabled={isUploading} onClick={() => removePhoto(index)} style={{ marginTop: 4 }}>Hapus</button>
            </div>
          ))}
        </div>
      )}
      {uploadError && <div className="file-upload-error">⚠️ {uploadError}</div>}
    </div>
  );
}
