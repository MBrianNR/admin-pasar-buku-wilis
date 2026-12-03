import type { Request, Response } from 'express';
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import db from '../config/db.js';
import { serverError } from '../utils/helpers.js';
import { kirimNotifikasiKePengguna } from '../utils/pushNotification.js';

type ForumRow = RowDataPacket & Record<string, unknown>;

const postColumns = `p.id, p.pengunjung_id, p.username, p.judul, p.isi, p.status, p.created_at,
    CAST(UNIX_TIMESTAMP(p.created_at) * 1000 AS UNSIGNED) AS created_at_epoch_ms,
    u.foto_profil_url,
    (SELECT COUNT(*) FROM forum_balasan b WHERE b.forum_post_id = p.id) AS jumlah_balasan`;

const findVisiblePost = async (postId: number): Promise<ForumRow | null> => {
    const [rows] = await db.query<ForumRow[]>(
        `SELECT ${postColumns} FROM forum_post p LEFT JOIN pengguna u ON u.id = p.pengunjung_id
         WHERE p.id = ? AND p.status IN ('disetujui', 'dipertahankan') LIMIT 1`,
        [postId]
    );
    return rows[0] ?? null;
};

export const daftarTopikPengunjung = async (_req: Request, res: Response): Promise<void> => {
    try {
        const [rows] = await db.query<ForumRow[]>(
            `SELECT ${postColumns} FROM forum_post p LEFT JOIN pengguna u ON u.id = p.pengunjung_id
             WHERE p.status IN ('disetujui', 'dipertahankan')
             ORDER BY p.created_at DESC, p.id DESC LIMIT 100`,
            []
        );
        res.status(200).json({ success: true, data: { topik: rows } });
    } catch (error) {
        serverError(res, error, 'Topik forum tidak dapat dimuat.');
    }
};

export const buatTopikPengunjung = async (req: Request, res: Response): Promise<void> => {
    const visitorId = Number(res.locals.pengunjungId);
    const judul = typeof req.body?.judul === 'string' ? req.body.judul.trim() : '';
    const isi = typeof req.body?.isi === 'string' ? req.body.isi.trim() : '';
    if (!judul || judul.length > 200 || !isi || isi.length > 10000) {
        res.status(400).json({ success: false, message: 'Judul (maksimal 200 karakter) dan isi (maksimal 10.000 karakter) wajib diisi.' });
        return;
    }
    try {
        const [users] = await db.query<ForumRow[]>('SELECT nama FROM pengguna WHERE id = ? LIMIT 1', [visitorId]);
        if (!users[0]) {
            res.status(401).json({ success: false, message: 'Akun tidak ditemukan. Silakan masuk kembali.' });
            return;
        }
        const [result] = await db.query<ResultSetHeader>(
            `INSERT INTO forum_post (pengunjung_id, username, judul, isi, status, alasan)
             VALUES (?, ?, ?, ?, 'disetujui', '')`,
            [visitorId, String(users[0].nama).slice(0, 80), judul, isi]
        );
        const post = await findVisiblePost(result.insertId);
        res.status(201).json({ success: true, message: 'Topik berhasil diterbitkan.', data: { topik: post } });
    } catch (error) {
        serverError(res, error, 'Topik forum gagal dibuat.');
    }
};

export const daftarBalasanTopikPengunjung = async (req: Request, res: Response): Promise<void> => {
    const postId = Number(req.params.id);
    if (!Number.isSafeInteger(postId) || postId <= 0) {
        res.status(400).json({ success: false, message: 'ID topik tidak valid.' });
        return;
    }
    try {
        const post = await findVisiblePost(postId);
        if (!post) {
            res.status(404).json({ success: false, message: 'Topik tidak ditemukan atau sudah dihapus.' });
            return;
        }
        const [replies] = await db.query<ForumRow[]>(
            `SELECT b.id, b.forum_post_id, b.pengunjung_id, b.isi, b.created_at,
                    CAST(UNIX_TIMESTAMP(b.created_at) * 1000 AS UNSIGNED) AS created_at_epoch_ms,
                    u.nama AS username, u.foto_profil_url
             FROM forum_balasan b JOIN pengguna u ON u.id = b.pengunjung_id
             WHERE b.forum_post_id = ? ORDER BY b.id ASC`,
            [postId]
        );
        res.status(200).json({ success: true, data: { balasan: replies } });
    } catch (error) {
        serverError(res, error, 'Balasan forum tidak dapat dimuat.');
    }
};

export const buatBalasanTopikPengunjung = async (req: Request, res: Response): Promise<void> => {
    const postId = Number(req.params.id);
    const visitorId = Number(res.locals.pengunjungId);
    const isi = typeof req.body?.isi === 'string' ? req.body.isi.trim() : '';
    if (!Number.isSafeInteger(postId) || postId <= 0 || !isi || isi.length > 10000) {
        res.status(400).json({ success: false, message: 'Isi balasan wajib diisi (maksimal 10.000 karakter).' });
        return;
    }
    try {
        const post = await findVisiblePost(postId);
        if (!post) {
            res.status(404).json({ success: false, message: 'Topik tidak ditemukan atau sudah dihapus.' });
            return;
        }
        const [result] = await db.query<ResultSetHeader>(
            'INSERT INTO forum_balasan (forum_post_id, pengunjung_id, isi) VALUES (?, ?, ?)',
            [postId, visitorId, isi]
        );
        const [rows] = await db.query<ForumRow[]>(
            `SELECT b.id, b.forum_post_id, b.pengunjung_id, b.isi, b.created_at,
                    CAST(UNIX_TIMESTAMP(b.created_at) * 1000 AS UNSIGNED) AS created_at_epoch_ms,
                    u.nama AS username, u.foto_profil_url
             FROM forum_balasan b JOIN pengguna u ON u.id = b.pengunjung_id WHERE b.id = ? LIMIT 1`,
            [result.insertId]
        );
        await notifikasiBalasanForum(postId, visitorId, isi, String(rows[0]?.username ?? ''), String(post.judul ?? ''));
        res.status(201).json({ success: true, data: { balasan: rows[0] } });
    } catch (error) {
        serverError(res, error, 'Balasan forum gagal dikirim.');
    }
};

// Push ke pemilik topik dan peserta lain yang pernah membalas (kecuali penulis balasan).
// Kontrak dengan aplikasi: data { tipe: 'forum_balasan', topik_id }, channel 'forum_balasan_v2'.
const notifikasiBalasanForum = async (postId: number, penulisId: number, isi: string, namaPenulis: string, judulTopik: string): Promise<void> => {
    try {
        const [pemilik] = await db.query<ForumRow[]>('SELECT pengunjung_id FROM forum_post WHERE id = ? LIMIT 1', [postId]);
        const [peserta] = await db.query<ForumRow[]>('SELECT DISTINCT pengunjung_id FROM forum_balasan WHERE forum_post_id = ?', [postId]);
        const penerima = [pemilik[0]?.pengunjung_id, ...peserta.map(r => r.pengunjung_id)]
            .map(Number)
            .filter(id => Number.isInteger(id) && id > 0 && id !== penulisId);
        if (penerima.length === 0) return;
        const ringkas = isi.length > 140 ? `${isi.slice(0, 137)}...` : isi;
        await kirimNotifikasiKePengguna(penerima, {
            judul: judulTopik ? `Balasan baru: ${judulTopik}`.slice(0, 80) : 'Balasan baru di forum',
            isi: namaPenulis ? `${namaPenulis}: ${ringkas}` : ringkas,
            data: { tipe: 'forum_balasan', topik_id: String(postId), id: String(postId) },
            tag: `forum_${postId}`,
            channelId: 'forum_balasan_v2',
        });
    } catch (error) {
        // Balasan sudah tersimpan; notifikasi gagal tidak boleh membuat request gagal.
        console.error('Notifikasi balasan forum gagal:', error);
    }
};
