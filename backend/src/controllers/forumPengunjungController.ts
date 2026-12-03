import type { Request, Response } from 'express';
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import db from '../config/db.js';
import { serverError } from '../utils/helpers.js';

type ForumRow = RowDataPacket & Record<string, unknown>;

const postColumns = `p.id, p.username, p.judul, p.isi, p.status, p.created_at,
    CAST(UNIX_TIMESTAMP(p.created_at) * 1000 AS UNSIGNED) AS created_at_epoch_ms,
    u.foto_profil_url,
    (SELECT COUNT(*) FROM forum_balasan b WHERE b.forum_post_id = p.id) AS jumlah_balasan`;

const findVisiblePost = async (postId: number, visitorId?: number): Promise<ForumRow | null> => {
    const [rows] = await db.query<ForumRow[]>(
        `SELECT ${postColumns} FROM forum_post p LEFT JOIN pengguna u ON u.id = p.pengunjung_id
         WHERE p.id = ? AND (p.status IN ('disetujui', 'dipertahankan')
           OR (p.status = 'pending' AND p.pengunjung_id = ?)) LIMIT 1`,
        [postId, visitorId ?? null]
    );
    return rows[0] ?? null;
};

export const daftarTopikPengunjung = async (_req: Request, res: Response): Promise<void> => {
    const visitorId = Number(res.locals.pengunjungId) || null;
    try {
        const [rows] = await db.query<ForumRow[]>(
            `SELECT ${postColumns} FROM forum_post p LEFT JOIN pengguna u ON u.id = p.pengunjung_id
             WHERE p.status IN ('disetujui', 'dipertahankan')
                OR (p.status = 'pending' AND p.pengunjung_id = ?)
             ORDER BY p.created_at DESC, p.id DESC LIMIT 100`,
            [visitorId]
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
             VALUES (?, ?, ?, ?, 'pending', '')`,
            [visitorId, String(users[0].nama).slice(0, 80), judul, isi]
        );
        const post = await findVisiblePost(result.insertId, visitorId);
        res.status(201).json({ success: true, message: 'Topik dikirim untuk moderasi admin.', data: { topik: post } });
    } catch (error) {
        serverError(res, error, 'Topik forum gagal dibuat.');
    }
};

export const daftarBalasanTopikPengunjung = async (req: Request, res: Response): Promise<void> => {
    const postId = Number(req.params.id);
    const visitorId = Number(res.locals.pengunjungId) || undefined;
    if (!Number.isSafeInteger(postId) || postId <= 0) {
        res.status(400).json({ success: false, message: 'ID topik tidak valid.' });
        return;
    }
    try {
        const post = await findVisiblePost(postId, visitorId);
        if (!post) {
            res.status(404).json({ success: false, message: 'Topik tidak ditemukan atau belum disetujui admin.' });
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
        const post = await findVisiblePost(postId, visitorId);
        if (!post) {
            res.status(404).json({ success: false, message: 'Topik tidak ditemukan atau belum disetujui admin.' });
            return;
        }
        if (post.status === 'pending') {
            res.status(409).json({ success: false, message: 'Balasan tersedia setelah topik disetujui admin.' });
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
        res.status(201).json({ success: true, data: { balasan: rows[0] } });
    } catch (error) {
        serverError(res, error, 'Balasan forum gagal dikirim.');
    }
};
