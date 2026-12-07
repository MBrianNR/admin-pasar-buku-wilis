import type { PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import db, { withTransaction } from '../config/db.js';
import { escapeLike } from '../utils/helpers.js';
import { hitungInfoJam, type StatusEfektif } from '../utils/jamOperasional.js';

export type StatusKios = 'buka' | 'pending' | 'tutup';
export type StatusOperasionalToko = 'buka' | 'tutup_sementara' | 'tutup';

export interface Kios {
    id: string;
    nama: string;
    pemilik: string;
    whatsapp: string;
    email: string;
    spesialisasi: string[];
    status: StatusKios;
    status_operasional: StatusOperasionalToko;
    jumlah_judul: number;
    tanggal_daftar: string;
    pengguna_id: number | null;
    tahun_berdiri: number | null;
    jam_operasional: string | null;
    // Hasil olahan jam_operasional + status_operasional (WIB, dihitung saat request)
    jam_buka: string | null;
    jam_tutup: string | null;
    buka_sekarang: boolean;
    status_efektif: StatusEfektif;
    foto_toko_url: string | null;
    foto_toko_file_key: string | null;
    dokumen_identitas_url: string | null;
    dokumen_identitas_file_key: string | null;
    email_pemohon: string | null;
}

// Data yang dikirim dari form (sudah dibersihkan validator)
export interface KiosInput {
    id: string;
    nama: string;
    pemilik: string;
    whatsapp: string;
    email: string;
    spesialisasi: string[];
    status: StatusKios;
    status_operasional?: StatusOperasionalToko;
    pengguna_id?: number | null;
    tahun_berdiri?: number | null;
    jam_operasional?: string | null;
    dokumen_identitas_url?: string | null;
    dokumen_identitas_file_key?: string | null;
}

export interface KiosProfileUpdate {
    nama: string;
    pemilik: string;
    whatsapp: string;
    status_operasional: StatusOperasionalToko;
    tahun_berdiri: number | null;
    jam_operasional: string;
    spesialisasi?: string[];
}

export interface KiosFilter {
    status?: string;
    blok?: string;
    q?: string;
}

export interface KiosDenah {
    id: string;
    nama: string;
    pemilik: string;
    status: StatusKios;
    status_operasional: StatusOperasionalToko;
    jumlah_judul: number;
    spesialisasi: string[];
    foto_toko_url: string | null;
    jam_operasional: string | null;
    jam_buka: string | null;
    jam_tutup: string | null;
    buka_sekarang: boolean;
    status_efektif: StatusEfektif;
}

interface KiosRow extends RowDataPacket {
    id: string;
    nama: string;
    pemilik: string;
    whatsapp: string;
    email: string;
    status: StatusKios;
    status_operasional?: StatusOperasionalToko;
    jumlah_judul: number;
    tanggal_daftar: string;
    spesialisasi: string | null; // gabungan nama spesialisasi dipisah "|"
    pengguna_id: number | null;
    tahun_berdiri: number | null;
    jam_operasional: string | null;
    foto_toko_url: string | null;
    foto_toko_file_key: string | null;
    dokumen_identitas_url: string | null;
    dokumen_identitas_file_key: string | null;
    email_pemohon: string | null;
}

const SELECT_KIOS = `
    SELECT k.id, k.nama, k.pemilik, k.whatsapp, k.email, k.status, k.status_operasional,
           (SELECT COUNT(*) FROM buku b WHERE b.kios_id = k.id) AS jumlah_judul,
           k.tanggal_daftar,
           k.pengguna_id, k.tahun_berdiri, k.jam_operasional, k.foto_toko_url, k.foto_toko_file_key,
           k.dokumen_identitas_url, k.dokumen_identitas_file_key,
           (SELECT p.email FROM pengguna p WHERE p.id = k.pengguna_id LIMIT 1) AS email_pemohon,
           GROUP_CONCAT(s.nama ORDER BY s.id SEPARATOR '|') AS spesialisasi
    FROM kios k
    LEFT JOIN kios_spesialisasi ks ON ks.kios_id = k.id
    LEFT JOIN spesialisasi s ON s.id = ks.spesialisasi_id`;

const statusManual = (status: StatusKios, operasional?: StatusOperasionalToko): StatusOperasionalToko =>
    operasional ?? (status === 'tutup' ? 'tutup_sementara' : 'buka');

const toKios = (r: KiosRow): Kios => ({
    id: r.id,
    nama: r.nama,
    pemilik: r.pemilik,
    whatsapp: r.whatsapp,
    email: r.email,
    spesialisasi: r.spesialisasi ? r.spesialisasi.split('|') : [],
    status: r.status,
    status_operasional: statusManual(r.status, r.status_operasional),
    jumlah_judul: Number(r.jumlah_judul),
    tanggal_daftar: r.tanggal_daftar,
    pengguna_id: r.pengguna_id == null ? null : Number(r.pengguna_id),
    tahun_berdiri: r.tahun_berdiri == null ? null : Number(r.tahun_berdiri),
    jam_operasional: r.jam_operasional || null,
    ...hitungInfoJam(statusManual(r.status, r.status_operasional), r.jam_operasional),
    foto_toko_url: r.foto_toko_url || null,
    foto_toko_file_key: r.foto_toko_file_key || null,
    dokumen_identitas_url: r.dokumen_identitas_url || null,
    dokumen_identitas_file_key: r.dokumen_identitas_file_key || null,
    email_pemohon: r.email_pemohon || null
});

const queryKiosRows = async <T extends RowDataPacket[]>(sql: string, values: any[] = []): Promise<T> => {
    try {
        const [rows] = await db.query<T>(sql, values);
        return rows;
    } catch (error) {
        const dbError = error as { code?: string; message?: string; sqlMessage?: string };
        const message = dbError.sqlMessage ?? dbError.message ?? '';
        if (dbError.code !== 'ER_BAD_FIELD_ERROR' || !message.includes('status_operasional')) throw error;
        const legacySql = sql.replace(/k\.status_operasional,\s*/g, '');
        const [rows] = await db.query<T>(legacySql, values);
        return rows;
    }
};

const buildWhere = (f: KiosFilter): { sql: string; params: string[] } => {
    const conditions: string[] = [];
    const params: string[] = [];

    if (f.status) {
        conditions.push('k.status = ?');
        params.push(f.status);
    }
    if (f.blok) {
        conditions.push('k.id LIKE ?');
        params.push(`${f.blok}-%`);
    }
    if (f.q) {
        conditions.push("CONCAT(k.nama, ' ', k.pemilik, ' ', k.id, ' ', k.whatsapp) LIKE ?");
        params.push(`%${escapeLike(f.q)}%`);
    }
    return { sql: conditions.length ? 'WHERE ' + conditions.join(' AND ') : '', params };
};

// Ganti seluruh spesialisasi sebuah kios (hapus lama, isi baru)
const setSpecializations = async (conn: PoolConnection, kiosId: string, names: string[]): Promise<void> => {
    await conn.query('DELETE FROM kios_spesialisasi WHERE kios_id = ?', [kiosId]);
    if (names.length) {
        await conn.query(
            'INSERT INTO kios_spesialisasi (kios_id, spesialisasi_id) SELECT ?, id FROM spesialisasi WHERE nama IN (?)',
            [kiosId, names]
        );
    }
};

export const KiosModel = {
    async findAll(
        filter: KiosFilter,
        opts: { pendingFirst?: boolean; limit?: number; offset?: number } = {}
    ): Promise<Kios[]> {
        const where = buildWhere(filter);
        const order = (opts.pendingFirst ? "k.status = 'pending' DESC, " : '') + 'k.id ASC';
        const params: (string | number)[] = [...where.params];
        let paging = '';
        if (opts.limit !== undefined) {
            paging = ' LIMIT ? OFFSET ?';
            params.push(opts.limit, opts.offset ?? 0);
        }

        const rows = await queryKiosRows<KiosRow[]>(
            `${SELECT_KIOS} ${where.sql} GROUP BY k.id ORDER BY ${order}${paging}`,
            params
        );
        return rows.map(toKios);
    },

    async count(filter: KiosFilter): Promise<number> {
        const where = buildWhere(filter);
        const [rows] = await db.query<RowDataPacket[]>(`SELECT COUNT(*) AS total FROM kios k ${where.sql}`, where.params);
        return Number(rows[0].total);
    },

    // Angka global (tidak terpengaruh filter) untuk kartu statistik Dashboard & halaman Toko
    async summary(): Promise<{ total: number; buka: number; pending: number; tutup: number }> {
        // Dihitung di sini (bukan di SQL) karena "buka" ikut jam buka/tutup kios saat ini (WIB)
        const rows = await queryKiosRows<RowDataPacket[]>('SELECT status, status_operasional, jam_operasional FROM kios');
        let buka = 0, pending = 0, tutup = 0;
        for (const r of rows) {
            if (r.status === 'pending') { pending++; continue; }
            const info = hitungInfoJam(statusManual(r.status, r.status_operasional), r.jam_operasional);
            if (info.buka_sekarang) buka++; else tutup++;
        }
        return { total: rows.length, buka, pending, tutup };
    },

    async findById(id: string): Promise<Kios | null> {
        const rows = await queryKiosRows<KiosRow[]>(`${SELECT_KIOS} WHERE k.id = ? GROUP BY k.id`, [id]);
        return rows[0] ? toKios(rows[0]) : null;
    },

    async findByPenggunaId(userId: number): Promise<Kios | null> {
        const rows = await queryKiosRows<KiosRow[]>(`${SELECT_KIOS} WHERE k.pengguna_id = ? GROUP BY k.id LIMIT 1`, [userId]);
        return rows[0] ? toKios(rows[0]) : null;
    },

    async findForDenah(): Promise<KiosDenah[]> {
        const rows = await queryKiosRows<RowDataPacket[]>(
            `SELECT k.id,
                    CASE WHEN k.status = 'pending' THEN 'Pengajuan diproses' ELSE k.nama END AS nama,
                    CASE WHEN k.status = 'pending' THEN 'Menunggu verifikasi' ELSE k.pemilik END AS pemilik,
                    k.status, k.status_operasional,
                    k.foto_toko_url, k.jam_operasional,
                    (SELECT COUNT(*) FROM buku b WHERE b.kios_id = k.id) AS jumlah_judul,
                    GROUP_CONCAT(s.nama ORDER BY s.id SEPARATOR '|') AS spesialisasi
             FROM kios k
             LEFT JOIN kios_spesialisasi ks ON ks.kios_id = k.id
             LEFT JOIN spesialisasi s ON s.id = ks.spesialisasi_id
             GROUP BY k.id ORDER BY k.id`
        );
        return rows.map(row => ({
            id: String(row.id),
            nama: String(row.nama),
            pemilik: String(row.pemilik),
            status: row.status as StatusKios,
            status_operasional: statusManual(row.status as StatusKios, row.status_operasional as StatusOperasionalToko | undefined),
            jumlah_judul: Number(row.jumlah_judul ?? 0),
            spesialisasi: typeof row.spesialisasi === 'string' ? row.spesialisasi.split('|') : [],
            foto_toko_url: typeof row.foto_toko_url === 'string' ? row.foto_toko_url : null,
            jam_operasional: typeof row.jam_operasional === 'string' ? row.jam_operasional : null,
            ...hitungInfoJam(
                statusManual(row.status as StatusKios, row.status_operasional as StatusOperasionalToko | undefined),
                typeof row.jam_operasional === 'string' ? row.jam_operasional : null
            ),
        }));
    },

    async updateProfilePhotoByUser(userId: number, url: string, fileKey: string): Promise<void> {
        await db.query(
            "UPDATE kios SET foto_toko_url = ?, foto_toko_file_key = ? WHERE pengguna_id = ? AND status <> 'pending'",
            [url, fileKey, userId]
        );
    },

    async updateProfileByUser(userId: number, profile: KiosProfileUpdate): Promise<void> {
        await withTransaction(async conn => {
            const [rows] = await conn.query<RowDataPacket[]>(
                "SELECT id FROM kios WHERE pengguna_id = ? AND status <> 'pending' LIMIT 1 FOR UPDATE",
                [userId]
            );
            if (!rows.length) return;
            const kiosId = String(rows[0].id);
            await conn.query(
                `UPDATE kios
                 SET nama = ?, pemilik = ?, whatsapp = ?, status_operasional = ?,
                     tahun_berdiri = ?, jam_operasional = ?
                 WHERE pengguna_id = ? AND status <> 'pending'`,
                [profile.nama, profile.pemilik, profile.whatsapp, profile.status_operasional,
                    profile.tahun_berdiri, profile.jam_operasional, userId]
            );
            if (profile.spesialisasi !== undefined) {
                await setSpecializations(conn, kiosId, profile.spesialisasi);
            }
        });
    },

    async submitApplication(data: KiosInput, userId: number): Promise<void> {
        await withTransaction(async conn => {
            const [existing] = await conn.query<RowDataPacket[]>('SELECT id FROM kios WHERE pengguna_id = ? LIMIT 1', [userId]);
            if (existing.length) throw Object.assign(new Error('Akun ini sudah mengirim pengajuan toko.'), { code: 'DUPLICATE_USER_STORE' });
            const [occupied] = await conn.query<RowDataPacket[]>('SELECT id FROM kios WHERE id = ? LIMIT 1', [data.id]);
            if (occupied.length) throw Object.assign(new Error(`Nomor kios ${data.id} sudah terdaftar. Pilih nomor kios lain.`), { code: 'ER_DUP_ENTRY' });
            await conn.query(
                `INSERT INTO kios (id, nama, pemilik, whatsapp, email, pengguna_id, status, jumlah_judul, tanggal_daftar,
                 tahun_berdiri, jam_operasional, dokumen_identitas_url, dokumen_identitas_file_key)
                 VALUES (?, ?, ?, ?, ?, ?, 'pending', 0, CURDATE(), ?, ?, ?, ?)`,
                [data.id, data.nama, data.pemilik, data.whatsapp, data.email, userId, data.tahun_berdiri ?? null,
                    data.jam_operasional ?? null, data.dokumen_identitas_url ?? null, data.dokumen_identitas_file_key ?? null]
            );
            await setSpecializations(conn, data.id, data.spesialisasi);
        });
    },

    async findByIds(ids: string[]): Promise<Kios[]> {
        if (ids.length === 0) return [];
        const rows = await queryKiosRows<KiosRow[]>(`${SELECT_KIOS} WHERE k.id IN (?) GROUP BY k.id ORDER BY k.id`, [ids]);
        return rows.map(toKios);
    },

    async create(data: KiosInput): Promise<void> {
        await withTransaction(async conn => {
            await conn.query(
                `INSERT INTO kios (id, nama, pemilik, whatsapp, email, status, jumlah_judul, tanggal_daftar)
                 VALUES (?, ?, ?, ?, ?, ?, 0, CURDATE())`,
                [data.id, data.nama, data.pemilik, data.whatsapp, data.email, data.status]
            );
            await setSpecializations(conn, data.id, data.spesialisasi);
        });
    },

    // Nomor kios boleh diganti (sama seperti form Edit Kios); tabel buku & spesialisasi ikut berubah (ON UPDATE CASCADE)
    async update(currentId: string, data: KiosInput): Promise<void> {
        await withTransaction(async conn => {
            await conn.query(
                `UPDATE kios SET id = ?, nama = ?, pemilik = ?, whatsapp = ?, email = ?,
                 status_operasional = ?, status = ?, jam_operasional = ?
                 WHERE id = ?`,
                [data.id, data.nama, data.pemilik, data.whatsapp, data.email, data.status_operasional ?? 'buka', data.status,
                    data.jam_operasional ?? null, currentId]
            );
            await setSpecializations(conn, data.id, data.spesialisasi);
        });
    },

    async updateStatus(id: string, status: StatusKios): Promise<boolean> {
        const [result] = await db.query<ResultSetHeader>(
            `UPDATE kios SET status = ?,
             status_operasional = CASE WHEN ? = 'tutup' THEN 'tutup_sementara' WHEN ? = 'buka' THEN 'buka' ELSE status_operasional END
             WHERE id = ?`,
            [status, status, status, id]
        );
        return result.affectedRows > 0;
    },

    async updateOperationalStatusByUser(userId: number, status: StatusOperasionalToko): Promise<boolean> {
        const [result] = await db.query<ResultSetHeader>(
            'UPDATE kios SET status_operasional = ? WHERE pengguna_id = ? AND status <> \'pending\'',
            [status, userId]
        );
        return result.affectedRows > 0;
    },

    async remove(id: string): Promise<boolean> {
        const [result] = await db.query<ResultSetHeader>('DELETE FROM kios WHERE id = ?', [id]);
        return result.affectedRows > 0;
    }
};
