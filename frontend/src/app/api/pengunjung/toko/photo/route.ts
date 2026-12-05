import { del, put } from '@vercel/blob';
import { NextRequest, NextResponse } from 'next/server';
import { generateSafeStorageKey, validateFileMetadata } from '@/lib/storage/validation';

export const runtime = 'nodejs';

const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').replace(/\/+$/, '');

function errorResponse(message: string, status: number) {
  return NextResponse.json({ success: false, message }, { status });
}

export async function POST(request: NextRequest) {
  const authorization = request.headers.get('authorization');
  if (!authorization?.startsWith('Bearer ')) return errorResponse('Silakan masuk untuk mengubah foto toko.', 401);

  const profileResponse = await fetch(`${API_URL}/api/pengunjung/profile`, {
    headers: { Authorization: authorization }, cache: 'no-store',
  }).catch(() => null);
  const profileResult = await profileResponse?.json().catch(() => null);
  const user = profileResult?.data?.user;
  if (!profileResponse?.ok || !profileResult?.success || !user?.id) {
    return errorResponse('Sesi akun tidak valid atau kedaluwarsa. Silakan masuk kembali.', 401);
  }

  const storeResponse = await fetch(`${API_URL}/api/pengunjung/toko`, {
    headers: { Authorization: authorization }, cache: 'no-store',
  }).catch(() => null);
  const storeResult = await storeResponse?.json().catch(() => null);
  const store = storeResult?.data?.kios;
  if (!storeResponse?.ok || !storeResult?.success || !store?.id || store.status === 'pending') {
    return errorResponse('Toko aktif tidak ditemukan.', 404);
  }

  let form: FormData;
  try { form = await request.formData(); } catch { return errorResponse('Data foto tidak dapat dibaca.', 400); }
  const file = form.get('photo');
  if (!(file instanceof File)) return errorResponse('Foto toko belum dipilih.', 400);

  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const isJpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    const isPng = bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e &&
      bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a;
    const contentType = isJpeg ? 'image/jpeg' : isPng ? 'image/png' : null;
    if (!contentType) return errorResponse('Foto toko harus berformat JPG, JPEG, atau PNG.', 400);
    const { validExt } = validateFileMetadata(contentType, file.name, file.size);
    const fileKey = generateSafeStorageKey(String(user.id), validExt)
      .replace(`uploads/${user.id}/`, `uploads/toko-profil/${user.id}/`);
    const blob = await put(fileKey, new Blob([bytes], { type: contentType }), {
      access: 'public', contentType, addRandomSuffix: false,
    });

    const saveResponse = await fetch(`${API_URL}/api/pengunjung/toko/photo`, {
      method: 'PUT',
      headers: { Authorization: authorization, 'Content-Type': 'application/json' },
      body: JSON.stringify({ foto_toko_url: blob.url, foto_toko_file_key: blob.pathname }),
      cache: 'no-store',
    }).catch(() => null);
    const saveResult = await saveResponse?.json().catch(() => null);
    if (!saveResponse?.ok || !saveResult?.success) {
      await del(blob.pathname).catch(() => undefined);
      return errorResponse(saveResult?.message || 'Foto terunggah, tetapi gagal disimpan ke toko.', saveResponse?.status || 502);
    }

    const oldKey = store.foto_toko_file_key;
    if (typeof oldKey === 'string' && oldKey !== blob.pathname &&
        oldKey.startsWith(`uploads/toko-profil/${user.id}/`)) {
      await del(oldKey).catch(() => undefined);
    }

    return NextResponse.json({ success: true, data: {
      foto_toko_url: blob.url,
      foto_toko_file_key: blob.pathname,
    } });
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : 'Upload foto toko gagal.', 400);
  }
}
