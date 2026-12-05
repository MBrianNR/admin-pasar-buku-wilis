'use client';

import { useApp } from './useApp';
import { KiosItem } from '@/types';
import { kiosSedangBuka } from '@/lib/statusKios';

export interface UseDenahReturn {
  selected: string;
  setSel: (sel: string) => void;
  ids: string[];
  kiosInView: KiosItem[];
  openCount: number;
  emptyCount: number;
  currentKios: KiosItem | undefined;
  allKios: KiosItem[];
  lastUpdate: string;
  openKiosForm: (kios?: KiosItem | null, pre?: string) => void;
  openProfileCatalog: (id: string) => void;
  updateDenah: () => void;
}

/**
 * Custom hook untuk denah pasar
 */
export function useDenah(): UseDenahReturn {
  const { data, selected, setSel, openKiosForm, openProfileCatalog, updateDenah } = useApp();

  const ids = [
    ...Array.from({ length: 21 }, (_, i) => `A-${String(i + 1).padStart(2, '0')}`),
    ...Array.from({ length: 23 }, (_, i) => `B-${String(i + 1).padStart(2, '0')}`),
    ...Array.from({ length: 22 }, (_, i) => `C-${String(i + 1).padStart(2, '0')}`),
  ];
  const kiosInView = ids.map(i => data.kios.find(k => k.id === i)).filter(Boolean) as KiosItem[];

  const openCount = kiosInView.filter(kiosSedangBuka).length;
  const emptyCount = ids.length - kiosInView.length;
  const currentKios = data.kios.find(x => x.id === selected);

  return {
    selected,
    setSel,
    ids,
    kiosInView,
    openCount,
    emptyCount,
    currentKios,
    allKios: data.kios,
    lastUpdate: data.upd,
    openKiosForm,
    openProfileCatalog,
    updateDenah
  };
}

export default useDenah;

