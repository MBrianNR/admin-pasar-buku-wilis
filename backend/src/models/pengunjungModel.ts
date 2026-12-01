import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import db from '../config/db.js';

export interface Pengunjung {
    id: number;
    nama: string;
    email: string;
    password_hash: string;
}

type PengunjungRow = Pengunjung & RowDataPacket;

export const PengunjungModel = {
    async findByEmail(email: string): Promise<Pengunjung | null> {
        const [rows] = await db.query<PengunjungRow[]>(
            'SELECT id, nama, email, password_hash FROM pengguna WHERE email = ? LIMIT 1',
            [email]
        );
        return rows[0] ?? null;
    },

    async create(nama: string, email: string, passwordHash: string): Promise<number> {
        const [result] = await db.query<ResultSetHeader>(
            'INSERT INTO pengguna (nama, email, password_hash) VALUES (?, ?, ?)',
            [nama, email, passwordHash]
        );
        return result.insertId;
    }
};
