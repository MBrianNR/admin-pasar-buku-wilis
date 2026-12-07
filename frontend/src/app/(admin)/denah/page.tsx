'use client';

import React, { useState } from 'react';
import { useDenah } from '@/hooks/useDenah';
import Stat from '@/components/common/Stat';
import DenahGrid from '@/components/denah/DenahGrid';
import DenahDetailSide from '@/components/denah/DenahDetailSide';

export default function Denah() {
  const {
    setSel: setGlobalSelection,
    ids,
    kiosInView,
    openCount,
    emptyCount,
    allKios,
    lastUpdate,
    openKiosForm,
    openProfileCatalog
  } = useDenah();
  const [sel, setSel] = useState('');

  const currentKios = sel ? allKios.find(x => x.id === sel) : undefined;

  const terdaftarCount = kiosInView.filter(k => k.s !== 'pending').length;

  return (
    <>
      <section className="stats">
        <Stat label="Total Kapasitas Kios" value={`${ids.length} Kios`} />
        <Stat label="Kios Aktif / Terbuka" value={`${openCount} Kios`} />
        <Stat
          label="Status Operasional"
          value={`${terdaftarCount ? Math.round((openCount / terdaftarCount) * 100) : 0}% Buka`}
        />
        <Stat label="Kosong / Tersedia" value={`${emptyCount} Kios`} />
      </section>

      <div className="grid2">
        <DenahGrid
          ids={ids}
          allKios={allKios}
          selectedSlot={sel}
          onSelectSlot={slot => {
            setSel(slot);
            setGlobalSelection(slot);
          }}
          lastUpdate={lastUpdate}
          kiosInView={kiosInView}
          emptyCount={emptyCount}
        />

        <DenahDetailSide
          kios={currentKios}
          slotId={sel}
          onEdit={k => openKiosForm(k)}
          onProfile={openProfileCatalog}
          onNewKios={(_, slot) => openKiosForm(null, slot)}
        />
      </div>
    </>
  );
}

