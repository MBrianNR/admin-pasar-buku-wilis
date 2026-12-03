import type { Request, Response } from 'express';
import db from '../config/db.js';
import { serverError } from '../utils/helpers.js';

const ambilToken = (req: Request): string =>
    typeof req.body?.token === 'string' ? req.body.token.trim() : '';

// POST /api/pengunjung/fcm-token  { token, platform? }
export const simpanFcmToken = async (req: Request, res: Response): Promise<void> => {
    const userId = Number(res.locals.pengunjungId);
    const token = ambilToken(req);
    const platform = typeof req.body?.platform === 'string' ? req.body.platform.slice(0, 20) : 'android';
    if (!token || token.length > 512) {
        res.status(400).json({ success: false, message: 'Token notifikasi tidak valid.' }); return;
    }
    try {
        // Satu perangkat bisa berganti akun: token dipindahkan ke akun yang sedang login.
        await db.query(
            `INSERT INTO fcm_token (pengguna_id, token, platform) VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE pengguna_id = VALUES(pengguna_id), platform = VALUES(platform), diperbarui_pada = CURRENT_TIMESTAMP`,
            [userId, token, platform]
        );
        res.json({ success: true, data: {} });
    } catch (error) { serverError(res, error, 'Token notifikasi gagal disimpan.'); }
};

// DELETE /api/pengunjung/fcm-token  { token }  (dipanggil saat logout)
export const hapusFcmToken = async (req: Request, res: Response): Promise<void> => {
    const userId = Number(res.locals.pengunjungId);
    const token = ambilToken(req);
    try {
        if (token) await db.query('DELETE FROM fcm_token WHERE pengguna_id = ? AND token = ?', [userId, token]);
        res.json({ success: true, data: {} });
    } catch (error) { serverError(res, error, 'Token notifikasi gagal dihapus.'); }
};
