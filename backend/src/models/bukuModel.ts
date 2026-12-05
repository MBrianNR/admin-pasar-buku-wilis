import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import db from '../config/db.js';
import { escapeLike } from '../utils/helpers.js';

export interface Buku {
    id: number;
    judul: string;
    penulis: string;
    kategori: string;
    kios_id: string;
    kios_nama: string;
    stok: number;
    harga: number;
    cover_url: string | null;
    cover_file_key: string | null;
    deskripsi: string | null;
    penerbit: string | null;
    tahun_terbit: number | null;
    kondisi_fisik: string | null;
    jumlah_halaman: number | null;
    foto_tambahan_urls: string[];
    foto_tambahan_file_keys: string[];
}

export interface BukuInput {
    judul: string;
    penulis: string;
    kategori: string;
    kios_id: string;
    stok: number;
    harga: number;
    cover_url?: string | null;
    cover_file_key?: string | null;
    deskripsi?: string | null;
    penerbit?: string | null;
    tahun_terbit?: number | null;
    kondisi_fisik?: string | null;
    jumlah_halaman?: number | null;
    foto_tambahan_urls?: string[];
    foto_tambahan_file_keys?: string[];
}

type BukuRow = Buku & RowDataPacket;

const SELECT_BUKU = `
    SELECT b.id, b.judul, b.penulis, s.nama AS kategori, b.kios_id, k.nama AS kios_nama, b.stok, b.harga,
           b.cover_url, b.cover_file_key, b.deskripsi, b.penerbit, b.tahun_terbit,
           b.kondisi_fisik, b.jumlah_halaman, b.foto_tambahan_urls, b.foto_tambahan_file_keys
    FROM buku b
    JOIN spesialisasi s ON s.id = b.spesialisasi_id
    JOIN kios k ON k.id = b.kios_id`;

const SEARCH = "CONCAT(b.judul, ' ', b.penulis, ' ', s.nama, ' ', b.kios_id, ' ', k.nama) LIKE ?";

const normalize = (r: BukuRow): Buku => ({
    id: r.id,
    judul: r.judul,
    penulis: r.penulis,
    kategori: r.kategori,
    kios_id: r.kios_id,
    kios_nama: r.kios_nama,
    stok: Number(r.stok),
    harga: Number(r.harga),
    cover_url: r.cover_url || null,
    cover_file_key: r.cover_file_key || null,
    deskripsi: r.deskripsi || null,
    penerbit: r.penerbit || null,
    tahun_terbit: r.tahun_terbit == null ? null : Number(r.tahun_terbit),
    kondisi_fisik: r.kondisi_fisik || null,
    jumlah_halaman: r.jumlah_halaman == null ? null : Number(r.jumlah_halaman),
    foto_tambahan_urls: parseJsonArray(r.foto_tambahan_urls),
    foto_tambahan_file_keys: parseJsonArray(r.foto_tambahan_file_keys)
});

const parseJsonArray = (value: unknown): string[] => {
    if (Array.isArray(value)) return value.filter((entry): entry is string => typeof entry === 'string');
    if (typeof value !== 'string') return [];
    try { const parsed: unknown = JSON.parse(value); return Array.isArray(parsed) ? parsed.filter((entry): entry is string => typeof entry === 'string') : []; }
    catch { return []; }
};

export const BukuModel = {
    async katalogRekomendasi(): Promise<Array<Pick<Buku, 'judul' | 'penulis' | 'kategori' | 'kios_id' | 'kios_nama' | 'stok' | 'harga' | 'deskripsi'>>> {
        const [rows] = await db.query<Array<RowDataPacket & {
            judul: string; penulis: string; kategori: string; kios_id: string;
            kios_nama: string; stok: number; harga: number; deskripsi: string | null;
        }>>(
            `SELECT b.judul, b.penulis, s.nama AS kategori, b.kios_id, k.nama AS kios_nama,
                    b.stok, b.harga, b.deskripsi
             FROM buku b
             JOIN spesialisasi s ON s.id = b.spesialisasi_id
             JOIN kios k ON k.id = b.kios_id
             WHERE b.stok > 0 AND k.status IN ('buka', 'tutup')
             ORDER BY b.id DESC LIMIT 80`
        );
        return rows.map(row => ({
            judul: row.judul,
            penulis: row.penulis,
            kategori: row.kategori,
            kios_id: row.kios_id,
            kios_nama: row.kios_nama,
            stok: Number(row.stok),
            harga: Number(row.harga),
            deskripsi: row.deskripsi
        }));
    },

    async findAll(q: string, limit: number, offset: number, kiosId?: string): Promise<Buku[]> {
        const conditions: string[] = [];
        const params: (string | number)[] = [];
        if (q) {
            conditions.push(SEARCH);
            params.push(`%${escapeLike(q)}%`);
        }
        if (kiosId) {
            conditions.push('b.kios_id = ?');
            params.push(kiosId);
        }
        const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
        const [rows] = await db.query<BukuRow[]>(
            `${SELECT_BUKU} ${where} ORDER BY b.id DESC LIMIT ? OFFSET ?`,
            [...params, limit, offset]
        );
        return rows.map(normalize);
    },

    async count(q: string, kiosId?: string): Promise<number> {
        const conditions: string[] = [];
        const params: string[] = [];
        if (q) {
            conditions.push(SEARCH);
            params.push(`%${escapeLike(q)}%`);
        }
        if (kiosId) {
            conditions.push('b.kios_id = ?');
            params.push(kiosId);
        }
        const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
        const [rows] = await db.query<RowDataPacket[]>(
            `SELECT COUNT(*) AS total FROM buku b
             JOIN spesialisasi s ON s.id = b.spesialisasi_id
             JOIN kios k ON k.id = b.kios_id ${where}`,
            params
        );
        return Number(rows[0].total);
    },

    // Kartu statistik halaman Katalog: total judul, total stok, kios terhubung
    async summary(): Promise<{ total_judul: number; total_stok: number; kios_terhubung: number }> {
        const [rows] = await db.query<RowDataPacket[]>(
            'SELECT COUNT(*) AS total_judul, COALESCE(SUM(stok), 0) AS total_stok, COUNT(DISTINCT kios_id) AS kios_terhubung FROM buku'
        );
        const r = rows[0];
        return {
            total_judul: Number(r.total_judul),
            total_stok: Number(r.total_stok),
            kios_terhubung: Number(r.kios_terhubung)
        };
    },

    async findById(id: number): Promise<Buku | null> {
        const [rows] = await db.query<BukuRow[]>(`${SELECT_BUKU} WHERE b.id = ?`, [id]);
        return rows[0] ? normalize(rows[0]) : null;
    },

    async create(data: BukuInput): Promise<number> {
        const [result] = await db.query<ResultSetHeader>(
            `INSERT INTO buku (judul, penulis, spesialisasi_id, kios_id, stok, harga, cover_url, cover_file_key, deskripsi, penerbit, tahun_terbit, kondisi_fisik, jumlah_halaman, foto_tambahan_urls, foto_tambahan_file_keys)
             SELECT ?, ?, id, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? FROM spesialisasi WHERE nama = ?`,
            [data.judul, data.penulis, data.kios_id, data.stok, data.harga, data.cover_url ?? null, data.cover_file_key ?? null,
                data.deskripsi ?? null, data.penerbit ?? null, data.tahun_terbit ?? null, data.kondisi_fisik ?? null,
                data.jumlah_halaman ?? null, JSON.stringify(data.foto_tambahan_urls ?? []), JSON.stringify(data.foto_tambahan_file_keys ?? []), data.kategori]
        );
        return result.insertId;
    },

    // Hanya kolom yang dikirim yang diubah
    async update(id: number, data: Partial<BukuInput>): Promise<boolean> {
        const sets: string[] = [];
        const params: any[] = [];

        if (data.judul !== undefined) { sets.push('judul = ?'); params.push(data.judul); }
        if (data.penulis !== undefined) { sets.push('penulis = ?'); params.push(data.penulis); }
        if (data.kategori !== undefined) {
            sets.push('spesialisasi_id = (SELECT id FROM spesialisasi WHERE nama = ?)');
            params.push(data.kategori);
        }
        if (data.kios_id !== undefined) { sets.push('kios_id = ?'); params.push(data.kios_id); }
        if (data.stok !== undefined) { sets.push('stok = ?'); params.push(data.stok); }
        if (data.harga !== undefined) { sets.push('harga = ?'); params.push(data.harga); }
        if (data.cover_url !== undefined) { sets.push('cover_url = ?'); params.push(data.cover_url); }
        if (data.cover_file_key !== undefined) { sets.push('cover_file_key = ?'); params.push(data.cover_file_key); }
        if (data.deskripsi !== undefined) { sets.push('deskripsi = ?'); params.push(data.deskripsi); }
        if (data.penerbit !== undefined) { sets.push('penerbit = ?'); params.push(data.penerbit); }
        if (data.tahun_terbit !== undefined) { sets.push('tahun_terbit = ?'); params.push(data.tahun_terbit); }
        if (data.kondisi_fisik !== undefined) { sets.push('kondisi_fisik = ?'); params.push(data.kondisi_fisik); }
        if (data.jumlah_halaman !== undefined) { sets.push('jumlah_halaman = ?'); params.push(data.jumlah_halaman); }
        if (data.foto_tambahan_urls !== undefined) { sets.push('foto_tambahan_urls = ?'); params.push(JSON.stringify(data.foto_tambahan_urls)); }
        if (data.foto_tambahan_file_keys !== undefined) { sets.push('foto_tambahan_file_keys = ?'); params.push(JSON.stringify(data.foto_tambahan_file_keys)); }

        if (sets.length === 0) return true;
        const [result] = await db.query<ResultSetHeader>(`UPDATE buku SET ${sets.join(', ')} WHERE id = ?`, [...params, id]);
        return result.affectedRows > 0;
    },

    async remove(id: number): Promise<boolean> {
        const [result] = await db.query<ResultSetHeader>('DELETE FROM buku WHERE id = ?', [id]);
        return result.affectedRows > 0;
    }
};
