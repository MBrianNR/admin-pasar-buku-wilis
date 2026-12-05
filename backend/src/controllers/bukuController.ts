import type { Request, Response } from 'express';
import { BukuModel } from '../models/bukuModel.js';
import type { BukuInput } from '../models/bukuModel.js';
import { KiosModel } from '../models/kiosModel.js';
import { parsePagination, queryText, serverError } from '../utils/helpers.js';

export const getBuku = async (req: Request, res: Response): Promise<void> => {
    const query = req.query as Record<string, unknown>;
    const q = queryText(query.q);
    const kiosId = queryText(query.kios_id);
    const { page, limit, offset } = parsePagination(query);

    try {
        const [data, total, ringkasan] = await Promise.all([
            BukuModel.findAll(q, limit, offset, kiosId || undefined),
            BukuModel.count(q, kiosId || undefined),
            BukuModel.summary()
        ]);

        res.status(200).json({
            success: true,
            data,
            pagination: { page, limit, total, total_pages: Math.max(1, Math.ceil(total / limit)) },
            ringkasan
        });
    } catch (error) {
        serverError(res, error, 'Gagal mengambil data buku.');
    }
};

export const getBukuById = async (req: Request, res: Response): Promise<void> => {
    try {
        const buku = await BukuModel.findById(Number(req.params.id));
        if (!buku) {
            res.status(404).json({ success: false, message: 'Buku tidak ditemukan.' });
            return;
        }
        res.status(200).json({ success: true, data: buku });
    } catch (error) {
        serverError(res, error, 'Gagal mengambil data buku.');
    }
};

export const createBuku = async (req: Request, res: Response): Promise<void> => {
    const data = req.body as BukuInput;

    try {
        if (!(await KiosModel.findById(data.kios_id))) {
            res.status(400).json({ success: false, message: `Kios ${data.kios_id} tidak ditemukan.` });
            return;
        }

        const id = await BukuModel.create(data);
        res.status(201).json({
            success: true,
            message: 'Buku ditambahkan ke katalog',
            data: await BukuModel.findById(id)
        });
    } catch (error) {
        serverError(res, error, 'Gagal menambahkan buku.');
    }
};

// Pemilik kios hanya boleh menerbitkan buku ke kios yang terhubung ke akunnya.
export const createBukuPengunjung = async (req: Request, res: Response): Promise<void> => {
    const penggunaId = Number(res.locals.pengunjungId);
    const data = req.body as BukuInput;

    try {
        const kios = await KiosModel.findByPenggunaId(penggunaId);
        if (!kios) {
            res.status(403).json({ success: false, message: 'Akun ini belum memiliki kios.' });
            return;
        }
        if (kios.status === 'pending') {
            res.status(403).json({ success: false, message: 'Pengajuan kios masih menunggu verifikasi.' });
            return;
        }

        const id = await BukuModel.create({ ...data, kios_id: kios.id });
        res.status(201).json({
            success: true,
            message: 'Buku berhasil diterbitkan ke katalog.',
            data: await BukuModel.findById(id)
        });
    } catch (error) {
        serverError(res, error, 'Gagal menambahkan buku.');
    }
};

export const updateBukuPengunjung = async (req: Request, res: Response): Promise<void> => {
    const penggunaId = Number(res.locals.pengunjungId);
    const bukuId = Number(req.params.id);
    const data = req.body as Partial<BukuInput>;
    try {
        const kios = await KiosModel.findByPenggunaId(penggunaId);
        if (!kios || kios.status === 'pending') {
            res.status(403).json({ success: false, message: 'Kios belum dapat mengelola katalog.' });
            return;
        }
        const buku = await BukuModel.findById(bukuId);
        if (!buku || buku.kios_id !== kios.id) {
            res.status(404).json({ success: false, message: 'Buku tidak ditemukan di kios Anda.' });
            return;
        }
        await BukuModel.update(bukuId, { ...data, kios_id: kios.id });
        res.status(200).json({ success: true, message: 'Buku berhasil diperbarui.', data: await BukuModel.findById(bukuId) });
    } catch (error) {
        serverError(res, error, 'Gagal memperbarui buku.');
    }
};

export const deleteBukuPengunjung = async (req: Request, res: Response): Promise<void> => {
    const penggunaId = Number(res.locals.pengunjungId);
    const bukuId = Number(req.params.id);
    try {
        const kios = await KiosModel.findByPenggunaId(penggunaId);
        if (!kios || kios.status === 'pending') {
            res.status(403).json({ success: false, message: 'Kios belum dapat mengelola katalog.' });
            return;
        }
        const buku = await BukuModel.findById(bukuId);
        if (!buku || buku.kios_id !== kios.id) {
            res.status(404).json({ success: false, message: 'Buku tidak ditemukan di kios Anda.' });
            return;
        }
        await BukuModel.remove(bukuId);
        res.status(200).json({ success: true, message: 'Buku berhasil dihapus.' });
    } catch (error) {
        serverError(res, error, 'Gagal menghapus buku.');
    }
};

export const updateBuku = async (req: Request, res: Response): Promise<void> => {
    const id = Number(req.params.id);
    const data = req.body as Partial<BukuInput>;

    try {
        if (!(await BukuModel.findById(id))) {
            res.status(404).json({ success: false, message: 'Buku tidak ditemukan.' });
            return;
        }
        if (data.kios_id && !(await KiosModel.findById(data.kios_id))) {
            res.status(400).json({ success: false, message: `Kios ${data.kios_id} tidak ditemukan.` });
            return;
        }

        await BukuModel.update(id, data);
        res.status(200).json({ success: true, message: 'Buku diperbarui', data: await BukuModel.findById(id) });
    } catch (error) {
        serverError(res, error, 'Gagal memperbarui buku.');
    }
};

export const deleteBuku = async (req: Request, res: Response): Promise<void> => {
    try {
        if (!(await BukuModel.remove(Number(req.params.id)))) {
            res.status(404).json({ success: false, message: 'Buku tidak ditemukan.' });
            return;
        }
        res.status(200).json({ success: true, message: 'Buku dihapus' });
    } catch (error) {
        serverError(res, error, 'Gagal menghapus buku.');
    }
};
