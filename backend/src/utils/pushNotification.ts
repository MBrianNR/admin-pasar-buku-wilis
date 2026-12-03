import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';
import type { RowDataPacket } from 'mysql2/promise';
import db from '../config/db.js';

// Kredensial service account dibaca dari env (pilih salah satu):
// - FIREBASE_SERVICE_ACCOUNT        : isi file JSON service account apa adanya (tempel langsung)
// - FIREBASE_SERVICE_ACCOUNT_BASE64 : isi file JSON yang di-encode base64
// Jangan commit file JSON-nya.
let app: App | null | undefined;

const bacaServiceAccount = (): Record<string, any> | null => {
    const mentah = process.env.FIREBASE_SERVICE_ACCOUNT?.trim();
    if (mentah) return JSON.parse(mentah);
    const encoded = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64?.trim();
    if (encoded) return JSON.parse(Buffer.from(encoded, 'base64').toString('utf8'));
    return null;
};

const firebaseApp = (): App | null => {
    if (app !== undefined) return app;
    try {
        const json = bacaServiceAccount();
        if (!json) {
            console.warn('FIREBASE_SERVICE_ACCOUNT belum diisi, push notification dilewati.');
            app = null;
            return app;
        }
        app = getApps()[0] ?? initializeApp({ credential: cert(json) });
    } catch (error) {
        console.error('Service account Firebase tidak valid:', error);
        app = null;
    }
    return app;
};

type TokenRow = RowDataPacket & { token: string };

export type IsiNotifikasi = {
    judul: string;
    isi: string;
    data?: Record<string, string>;
    // Notifikasi dengan tag sama saling menggantikan (tidak menumpuk per pesan).
    tag?: string;
    // Channel Android; default 'chat'. Forum memakai 'forum_balasan_v2'.
    channelId?: string;
};

// Kirim notifikasi ke semua perangkat milik pengguna. Fungsi ini sengaja di-await
// oleh controller: di Vercel (serverless), proses yang belum selesai saat respons
// dikirim bisa dibekukan, sehingga notifikasi terlambat atau tidak terkirim.
export const kirimNotifikasiKePengguna = async (penggunaIds: number[], pesan: IsiNotifikasi): Promise<void> => {
    const firebase = firebaseApp();
    const ids = [...new Set(penggunaIds.filter(id => Number.isInteger(id) && id > 0))];
    if (!firebase || ids.length === 0) return;

    try {
        const [rows] = await db.query<TokenRow[]>('SELECT token FROM fcm_token WHERE pengguna_id IN (?)', [ids]);
        const tokens = rows.map(r => r.token);
        if (tokens.length === 0) return;

        const body = pesan.isi.length > 180 ? `${pesan.isi.slice(0, 177)}...` : pesan.isi;
                const result = await getMessaging(firebase).sendEachForMulticast({
            tokens,
            notification: { title: pesan.judul, body },
            data: pesan.data ?? {},
            android: {
                // priority high = dikirim langsung walau HP sedang mode hemat daya (Doze)
                priority: 'high',
                ttl: 60 * 60 * 1000,
                notification: {
                    // Harus sama dengan channel yang dibuat aplikasi (prioritas tinggi = pop-up).
                    channelId: pesan.channelId ?? (String(pesan.data?.tipe ?? '').startsWith('forum') ? 'forum_balasan_v2' : 'chat'),
                    tag: pesan.tag,
                    sound: 'default',
                    defaultVibrateTimings: true,
                },
            },
        });

        // Hapus token yang sudah tidak berlaku (aplikasi di-uninstall, data dihapus, dll.)
        const mati = result.responses
            .map((r, i) => (!r.success && ['messaging/registration-token-not-registered', 'messaging/invalid-registration-token']
                .includes(r.error?.code ?? '') ? tokens[i] : null))
            .filter((t): t is string => t !== null);
        if (mati.length > 0) await db.query('DELETE FROM fcm_token WHERE token IN (?)', [mati]);
    } catch (error) {
        // Notifikasi gagal tidak boleh membuat pesan chat ikut gagal.
        console.error('Push notification gagal dikirim:', error);
    }
};
