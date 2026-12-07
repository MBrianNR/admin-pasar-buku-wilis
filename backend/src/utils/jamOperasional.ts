// Jam buka & tutup kios.
// Kolom `jam_operasional` di database berupa teks bebas (contoh: "08.30 - 17.00 WIB" atau
// "Senin - Minggu: 08.30 - 18.00 WIB"). Helper ini mengambil jam buka/tutup dari teks itu lalu
// menghitung apakah kios sedang buka SEKARANG (WIB, UTC+7) supaya semua aplikasi memakai angka yang sama.

export type StatusOperasional = 'buka' | 'tutup_sementara' | 'tutup';
export type StatusEfektif = StatusOperasional | 'di_luar_jam';

export interface RentangJam {
    buka: string;   // "08:30"
    tutup: string;  // "17:00"
    bukaMenit: number;
    tutupMenit: number;
}

export interface InfoJam {
    jam_buka: string | null;
    jam_tutup: string | null;
    buka_sekarang: boolean;
    status_efektif: StatusEfektif;
}

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const POLA_RENTANG = /(?<!\d)(\d{1,2})(?:[.:](\d{2}))?\s*(?:-|–|—|s\/d|sd|sampai|hingga)\s*(\d{1,2})(?:[.:](\d{2}))?(?!\d)/i;

const dua = (n: number): string => String(n).padStart(2, '0');
const format = (menit: number): string => (menit === 1440 ? '24:00' : `${dua(Math.floor(menit / 60))}:${dua(menit % 60)}`);

const keMenit = (jam: string, menit: string | undefined): number | null => {
    const h = Number(jam);
    const m = menit === undefined ? 0 : Number(menit);
    if (!Number.isInteger(h) || !Number.isInteger(m) || m > 59 || h > 24 || (h === 24 && m !== 0)) return null;
    return h * 60 + m;
};

// Ambil rentang jam pertama dari teks. Mengembalikan null kalau tidak ada rentang yang valid.
export const parseJamOperasional = (teks: string | null | undefined): RentangJam | null => {
    if (!teks) return null;
    const cocok = POLA_RENTANG.exec(teks);
    if (!cocok) return null;
    const bukaMenit = keMenit(cocok[1], cocok[2]);
    const tutupMenit = keMenit(cocok[3], cocok[4]);
    if (bukaMenit === null || tutupMenit === null || bukaMenit === tutupMenit) return null;
    return { buka: format(bukaMenit), tutup: format(tutupMenit), bukaMenit, tutupMenit };
};

export const menitWibSekarang = (sekarang: Date = new Date()): number => {
    const wib = new Date(sekarang.getTime() + WIB_OFFSET_MS);
    return wib.getUTCHours() * 60 + wib.getUTCMinutes();
};

const dalamRentang = (r: RentangJam, menit: number): boolean =>
    r.tutupMenit > r.bukaMenit
        ? menit >= r.bukaMenit && menit < r.tutupMenit
        : menit >= r.bukaMenit || menit < r.tutupMenit; // lewat tengah malam

// Status yang dilihat pengunjung: pilihan manual pemilik/admin (tutup sementara, tutup) selalu menang;
// kalau statusnya "buka", kios dianggap tutup di luar jam operasional.
export const hitungInfoJam = (
    statusManual: StatusOperasional,
    teksJam: string | null | undefined,
    sekarang: Date = new Date()
): InfoJam => {
    const rentang = parseJamOperasional(teksJam);
    const diLuarJam = statusManual === 'buka' && rentang !== null && !dalamRentang(rentang, menitWibSekarang(sekarang));
    const status_efektif: StatusEfektif = diLuarJam ? 'di_luar_jam' : statusManual;
    return {
        jam_buka: rentang?.buka ?? null,
        jam_tutup: rentang?.tutup ?? null,
        buka_sekarang: status_efektif === 'buka',
        status_efektif
    };
};
