'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { KiosItem } from '@/types';

type SlotPosition = { id: string; x: number; y: number; w: number; h: number };

const spot = (id: string, x: number, y: number, w = 49, h = 30): SlotPosition => ({ id, x, y, w, h });

const SPOTS: SlotPosition[] = [
  spot('A-02', 50, 90, 30, 50), spot('A-01', 50, 140, 30, 50), spot('A-03', 110, 90, 30, 60),
  spot('A-21', 141, 90), spot('A-20', 190, 90), spot('A-04', 141, 120), spot('A-05', 190, 120),
  spot('A-19', 271, 90), spot('A-18', 320, 90, 50), spot('A-17', 370, 90, 50),
  spot('A-06', 271, 120), spot('A-07', 320, 120, 50), spot('A-08', 370, 120, 50),
  spot('A-16', 451, 90), spot('A-15', 500, 90, 50), spot('A-14', 550, 90, 50), spot('A-13', 600, 90, 50),
  spot('A-09', 451, 120), spot('A-10', 500, 120, 50), spot('A-11', 550, 120, 50), spot('A-12', 600, 120, 50),
  spot('B-23', 711, 90), spot('B-22', 761, 90), spot('B-21', 811, 90), spot('B-20', 861, 90),
  spot('B-01', 711, 120), spot('B-02', 761, 120), spot('B-03', 811, 120), spot('B-04', 861, 120),
  spot('B-19', 941, 90), spot('B-18', 991, 90), spot('B-17', 1041, 90),
  spot('B-05', 941, 120), spot('B-06', 991, 120), spot('B-07', 1041, 120),
  spot('B-16', 1121, 90), spot('B-15', 1171, 90), spot('B-14', 1221, 90),
  spot('B-08', 1121, 120), spot('B-09', 1171, 120), spot('B-10', 1221, 120),
  spot('B-13', 1300, 50, 30, 40), spot('B-12', 1300, 90, 30, 50), spot('B-11', 1300, 140, 30, 50),
  ...Array.from({ length: 22 }, (_, i) => spot(`C-${String(i + 1).padStart(2, '0')}`, 181 + i * 50.9, 30, 50.9, 30)),
];

export interface DenahGridProps {
  ids: string[];
  allKios: KiosItem[];
  selectedSlot: string;
  onSelectSlot: (slotId: string) => void;
  lastUpdate?: string;
  kiosInView: KiosItem[];
  emptyCount: number;
}

export default function DenahGrid({
  ids,
  allKios,
  selectedSlot,
  onSelectSlot,
  lastUpdate,
  kiosInView,
  emptyCount
}: DenahGridProps) {
  const viewport = useRef<HTMLDivElement>(null);
  const dragStart = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const [scale, setScale] = useState(0.12);
  const [offset, setOffset] = useState({ x: 0, y: 30 });

  useEffect(() => {
    const node = viewport.current;
    if (!node) return;
    const initialScale = 0.55;
    setScale(initialScale);
    setOffset({
      x: node.clientWidth / 2 - 1360 * initialScale,
      y: node.clientHeight / 2 - 224 * initialScale,
    });
  }, []);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('button')) return;
    const node = viewport.current;
    if (!node) return;
    dragStart.current = { x: event.clientX, y: event.clientY, left: offset.x, top: offset.y };
    node.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragStart.current) return;
    setOffset({
      x: dragStart.current.left + event.clientX - dragStart.current.x,
      y: dragStart.current.top + event.clientY - dragStart.current.y,
    });
  };

  const onPointerUp = () => { dragStart.current = null; };
  const zoomBy = (delta: number) => setScale(value => Math.min(2.5, Math.max(0.08, value + delta)));
  const fitMap = () => {
    const node = viewport.current;
    if (!node) return;
    setScale(Math.min(1, node.clientWidth / 2720, node.clientHeight / 448));
    setOffset({ x: 0, y: 18 });
  };

  const renderSlot = (slot: SlotPosition) => {
    const kios = allKios.find(item => item.id === slot.id);
    const selected = slot.id === selectedSlot;
    const labelStatus = !kios
      ? 'Tersedia'
      : kios.s === 'pending'
        ? 'Menunggu'
        : kios.status_operasional === 'tutup'
          ? 'Tutup'
          : kios.status_operasional === 'tutup_sementara'
            ? 'Tutup sementara'
            : 'Buka';
    const warnaTitik = labelStatus === 'Buka' || labelStatus === 'Tersedia'
      ? '#21876b'
      : labelStatus === 'Menunggu'
        ? '#d99b1d'
        : '#dc2626';
    const color = selected
      ? '#08749b'
      : !kios
        ? '#d9f4e9'
        : kios.s === 'pending'
          ? '#fff4d6'
          : labelStatus === 'Tutup'
            ? '#e2e8f0'
            : labelStatus === 'Tutup sementara'
              ? '#e2e8f0'
              : '#fff';
    const textColor = selected
      ? '#fff'
      : !kios
        ? '#14795f'
        : kios.s === 'pending'
          ? '#9a6700'
          : labelStatus === 'Tutup' || labelStatus === 'Tutup sementara'
            ? '#64748b'
            : '#172033';
    return (
      <button
        key={slot.id}
        type="button"
        title={`${slot.id} · ${kios?.n || 'Tersedia'}`}
        aria-label={`${slot.id}, ${kios?.n || 'tersedia'}`}
        onClick={() => onSelectSlot(slot.id)}
        style={{
          position: 'absolute', left: slot.x * 2, top: slot.y * 2, width: slot.w * 2, height: slot.h * 2,
          padding: 4, border: selected ? '2px solid #075985' : `1px solid ${!kios ? '#21876b' : kios.s === 'pending' ? '#d99b1d' : labelStatus === 'Tutup' || labelStatus === 'Tutup sementara' ? '#cbd5e1' : '#b9dceb'}`,
          background: color, color: textColor,
          font: '600 10px var(--font-mono)', cursor: 'pointer',
          display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 2,
          borderRadius: 8, overflow: 'visible', zIndex: selected ? 3 : 1,
        }}
      >
        <span style={{ fontSize: 12, fontWeight: 800, lineHeight: 1.1 }}>{slot.id}</span>
        <span style={{ maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', font: '500 9px var(--font-jakarta)' }}>{kios?.n || 'Tersedia'}</span>
        {selected && kios?.s !== 'pending' && (
          <span style={{ position: 'absolute', top: -9, right: 0, display: 'inline-flex', alignItems: 'center', gap: 4, borderRadius: 14, background: '#ffc928', color: '#172033', padding: '3px 7px', font: '800 8px var(--font-jakarta)', whiteSpace: 'nowrap', boxShadow: '0 1px 3px rgba(15,23,42,.2)' }}>
            <span style={{ width: 7, height: 7, flex: '0 0 7px', borderRadius: '50%', background: warnaTitik }} />
            {labelStatus}
          </span>
        )}
      </button>
    );
  };

  return (
    <section className="card dt">
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <h3 style={{ fontSize: 16 }}>Denah Pasar Wilis</h3>
          <small style={{ color: 'var(--mut)' }}>
            Geser denah untuk berpindah dan gunakan roda mouse untuk zoom. Pilih nomor kios untuk melihat rinciannya.
            {lastUpdate ? ` Diperbarui: ${lastUpdate}` : ''}
          </small>
        </div>
        <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
          <button className="btn o" type="button" title="Perkecil" onClick={() => zoomBy(-0.15)}>−</button>
          <button className="btn o" type="button" title="Perbesar" onClick={() => zoomBy(0.15)}>+</button>
          <button className="btn o" type="button" title="Lihat seluruh denah" onClick={fitMap}>Fit</button>
        </div>
      </div>

      <div
        ref={viewport}
        className="denah-viewport"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onWheel={event => {
          event.preventDefault();
          zoomBy(event.deltaY < 0 ? 0.08 : -0.08);
        }}
      >
        <div className="denah-canvas" style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})` }}>
          <div
            className="denah-floor-line"
            style={{ left: 100, top: 380, width: 2500, height: 22 }}
          >
            Garis Putus Lantai
          </div>
          <div
            className="map-facility highlight"
            style={{ left: 100, top: 60, width: 78, height: 118, whiteSpace: 'pre-line' }}
          >
            Musholla{'\n'}Al-Ikhlas
          </div>
          <div className="map-facility highlight" style={{ left: 180, top: 60, width: 60, height: 40 }}>Wudhu</div>
          <div className="map-facility" style={{ left: 240, top: 60, width: 60, height: 40 }}>Toilet</div>
          <div className="map-facility" style={{ left: 300, top: 60, width: 60, height: 40 }}>Toilet</div>
          <div className="map-facility highlight" style={{ left: 2600, top: 380, width: 72, height: 62 }}>Kantor</div>
          {SPOTS.map(renderSlot)}
        </div>
      </div>

      <div className="leg">
        <span><i className="denah-dot selected" /> Kios Terpilih{selectedSlot ? ` (${selectedSlot})` : ''}</span>
        <span><i className="denah-dot open" /> Kios Buka</span>
        <span><i className="denah-dot available" /> Stan Tersedia</span>
        <span><i className="denah-dot closed" /> Tutup / Tutup sementara</span>
        <span>Pilih petak untuk melihat status dan informasi kios.</span>
        <span className="denah-count">{kiosInView.length} terdaftar · {emptyCount} tersedia</span>
      </div>
    </section>
  );
}
