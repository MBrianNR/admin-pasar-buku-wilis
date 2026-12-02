import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import db from '../config/db.js';

export interface Pengunjung {
    id: number;
    nama: string;
    email: string;
    password_hash: string;
    foto_profil_url: string | null;
    foto_profil_file_key: string | null;
}

type PengunjungRow = Pengunjung & RowDataPacket;

export const PengunjungModel = {
    async findByEmail(email: string): Promise<Pengunjung | null> {
        const [rows] = await db.query<PengunjungRow[]>(
            'SELECT id, nama, email, password_hash, foto_profil_url, foto_profil_file_key FROM pengguna WHERE email = ? LIMIT 1',
            [email]
        );
        return rows[0] ?? null;
    },

    async findById(id: number): Promise<Omit<Pengunjung, 'password_hash'> | null> {
        const [rows] = await db.query<(Omit<Pengunjung, 'password_hash'> & RowDataPacket)[]>(
            'SELECT id, nama, email, foto_profil_url, foto_profil_file_key FROM pengguna WHERE id = ? LIMIT 1',
            [id]
        );
        return rows[0] ?? null;
    },

    async updateProfilePhoto(id: number, url: string, fileKey: string): Promise<void> {
        await db.query(
            'UPDATE pengguna SET foto_profil_url = ?, foto_profil_file_key = ? WHERE id = ?',
            [url, fileKey, id]
        );
    },

    async create(nama: string, email: string, passwordHash: string): Promise<number> {
        const [result] = await db.query<ResultSetHeader>(
            'INSERT INTO pengguna (nama, email, password_hash) VALUES (?, ?, ?)',
            [nama, email, passwordHash]
        );
        return result.insertId;
    },

    async findByGoogleId(googleId: string): Promise<{ id: number } | null> {
        const [rows] = await db.query<({ id: number } & RowDataPacket)[]>(
            'SELECT id FROM pengguna WHERE google_id = ? LIMIT 1',
            [googleId]
        );
        return rows[0] ?? null;
    },

    // Hubungkan akun email yang sudah ada dengan Google; foto Google hanya dipakai kalau belum punya foto
    async linkGoogle(id: number, googleId: string, fotoUrl: string | null): Promise<void> {
        await db.query(
            'UPDATE pengguna SET google_id = ?, foto_profil_url = COALESCE(foto_profil_url, ?) WHERE id = ?',
            [googleId, fotoUrl, id]
        );
    },

    async createGoogle(nama: string, email: string, passwordHash: string, googleId: string, fotoUrl: string | null): Promise<number> {
        const [result] = await db.query<ResultSetHeader>(
            'INSERT INTO pengguna (nama, email, password_hash, google_id, foto_profil_url) VALUES (?, ?, ?, ?, ?)',
            [nama, email, passwordHash, googleId, fotoUrl]
        );
        return result.insertId;
    }
};
