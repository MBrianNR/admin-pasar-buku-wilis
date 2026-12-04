'use client';

import React, { useRef, useState } from 'react';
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
  const [scale, setScale] = useState(0.65);
  const [offset, setOffset] = useState({ x: 0, y: 30 });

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
  const zoomBy = (delta: number) => setScale(value => Math.min(2.5, Math.max(0.2, value + delta)));
  const fitMap = () => {
    const node = viewport.current;
    if (!node) return;
    setScale(Math.min(1, node.clientWidth / 1360, node.clientHeight / 224));
    setOffset({ x: 0, y: 18 });
  };

  const renderSlot = (slot: SlotPosition) => {
    const kios = allKios.find(item => item.id === slot.id);
    const selected = slot.id === selectedSlot;
    const color = selected
      ? '#08749b'
      : kios?.s === 'pending'
        ? 'rgba(245, 158, 11, .30)'
        : kios?.s === 'tutup'
          ? 'rgba(100, 116, 139, .26)'
          : kios
            ? 'rgba(16, 185, 129, .22)'
            : 'rgba(16, 185, 129, .10)';
    return (
      <button
        key={slot.id}
        type="button"
        title={`${slot.id} · ${kios?.n || 'Tersedia'}`}
        aria-label={`${slot.id}, ${kios?.n || 'tersedia'}`}
        onClick={() => onSelectSlot(slot.id)}
        style={{
          position: 'absolute', left: slot.x, top: slot.y, width: slot.w, height: slot.h,
          padding: 0, border: selected ? '2px solid #075985' : 'none',
          background: color, color: selected ? '#fff' : 'transparent',
          font: '600 10px var(--font-mono)', cursor: 'pointer',
          display: 'grid', placeItems: 'center', borderRadius: 2,
        }}
      >
        {slot.id}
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
          <img src="/images/denah-pasar-wilis.png" alt="Denah Pasar Buku Wilis" draggable={false} />
          {SPOTS.map(renderSlot)}
        </div>
      </div>

      <div className="leg">
        <span><i className="denah-dot selected" /> Kios Terpilih ({selectedSlot})</span>
        <span><i className="denah-dot occupied" /> Terdaftar ({kiosInView.length})</span>
        <span><i className="denah-dot available" /> Tersedia ({emptyCount} dari {ids.length})</span>
      </div>
    </section>
  );
}
