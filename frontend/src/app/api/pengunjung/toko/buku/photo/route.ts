import { put } from '@vercel/blob';
import { NextRequest, NextResponse } from 'next/server';
import { generateSafeStorageKey, validateFileMetadata } from '@/lib/storage/validation';

export const runtime = 'nodejs';

const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').replace(/\/+$/, '');

function backendConfigured(): boolean {
  const hostname = new URL(API_URL).hostname;
  return !process.env.VERCEL || (Boolean(process.env.NEXT_PUBLIC_API_URL) && !['localhost', '127.0.0.1'].includes(hostname));
}

function errorResponse(message: string, status: number) {
  return NextResponse.json({ success: false, message }, { status });
}

export async function POST(request: NextRequest) {
  const authorization = request.headers.get('authorization');
  if (!authorization?.startsWith('Bearer ')) return errorResponse('Silakan masuk untuk mengunggah foto buku.', 401);
  if (!backendConfigured()) return errorResponse('Backend belum dikonfigurasi untuk upload foto buku.', 503);

  const profileResponse = await fetch(`${API_URL}/api/pengunjung/profile`, {
    headers: { Authorization: authorization }, cache: 'no-store',
  }).catch(() => null);
  const profileResult = await profileResponse?.json().catch(() => null);
  const user = profileResult?.data?.user;
  if (!profileResponse?.ok || !profileResult?.success || !user?.id) {
    return errorResponse('Sesi akun tidak valid atau kedaluwarsa. Silakan masuk kembali.', 401);
  }

  let form: FormData;
  try { form = await request.formData(); } catch { return errorResponse('Data foto tidak dapat dibaca.', 400); }
  const file = form.get('photo');
  if (!(file instanceof File)) return errorResponse('Foto buku belum dipilih.', 400);

  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const isJpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    const isPng = bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e &&
      bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a;
    const isWebp = bytes.length >= 12 && new TextDecoder().decode(bytes.slice(0, 4)) === 'RIFF' &&
      new TextDecoder().decode(bytes.slice(8, 12)) === 'WEBP';
    const contentType = isJpeg ? 'image/jpeg' : isPng ? 'image/png' : isWebp ? 'image/webp' : null;
    if (!contentType) return errorResponse('Foto harus berformat JPG, PNG, atau WEBP.', 400);
    const { validExt } = validateFileMetadata(contentType, file.name, file.size);
    const fileKey = generateSafeStorageKey(String(user.id), validExt)
      .replace(`uploads/${user.id}/`, `uploads/buku/${user.id}/`);
    const blob = await put(fileKey, new Blob([bytes], { type: contentType }), {
      access: 'public', contentType, addRandomSuffix: false,
    });
    return NextResponse.json({ success: true, data: { url: blob.url } });
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : 'Upload foto buku gagal.', 400);
  }
}
