import type { Request, Response } from 'express';
import { ForumModel } from '../models/forumModel.js';
import type { PostInput } from '../models/forumModel.js';
import { isForumStatus } from '../middlewares/validator.js';
import { queryText, serverError } from '../utils/helpers.js';

// Tanpa ?status= : postingan lama yang perlu perhatian. Dengan ?status= : daftar sesuai status.
export const getForum = async (req: Request, res: Response): Promise<void> => {
    const status = queryText(req.query.status);
    if (status && !isForumStatus(status)) {
        res.status(400).json({
            success: false,
            message: 'Filter status harus salah satu dari: pending, laporan, disetujui, dipertahankan, dihapus.'
        });
        return;
    }

    try {
        const [data, ringkasan] = await Promise.all([ForumModel.findAll(status || undefined), ForumModel.summary()]);
        res.status(200).json({ success: true, data, ringkasan });
    } catch (error) {
        serverError(res, error, 'Gagal mengambil postingan forum.');
    }
};

// Endpoint administrasi lama; forum aplikasi pengunjung menerbitkan topik langsung.
export const createPost = async (req: Request, res: Response): Promise<void> => {
    try {
        const id = await ForumModel.create(req.body as PostInput);
        res.status(201).json({
            success: true,
            message: 'Postingan berhasil dibuat.',
            data: await ForumModel.findById(id)
        });
    } catch (error) {
        serverError(res, error, 'Gagal membuat postingan.');
    }
};

// Postingan ditandai dihapus supaya riwayat tetap tercatat dan tidak tampil di aplikasi.
export const deletePost = async (req: Request, res: Response): Promise<void> => {
    const id = Number(req.params.id);

    try {
        const post = await ForumModel.findById(id);
        if (!post) {
            res.status(404).json({ success: false, message: 'Postingan tidak ditemukan.' });
            return;
        }

        if (!(await ForumModel.remove(id, res.locals.userId as number))) {
            res.status(409).json({ success: false, message: 'Postingan sudah dimoderasi.' });
            return;
        }

        res.status(200).json({ success: true, message: 'Postingan dihapus', data: await ForumModel.findById(id) });
    } catch (error) {
        serverError(res, error, 'Gagal menghapus postingan.');
    }
};
