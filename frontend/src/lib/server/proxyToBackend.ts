/**
 * Penerus request dari browser ke backend Express (`/api/*`).
 *
 * Dipakai oleh `src/app/api/[...path]/route.ts`. Keuntungannya:
 * - Browser hanya bicara dengan origin sendiri, jadi tidak ada preflight CORS
 *   dan tidak ada blokir "mixed content" saat frontend https memanggil backend http.
 * - Alamat backend hanya perlu diketahui server (BACKEND_URL), bukan browser.
 */

import { NextRequest, NextResponse } from 'next/server';
import { BackendConfigError, buildBackendUrl, getBackendOrigin } from './backendOrigin';

/** Batas waktu menunggu backend (ms). */
const BACKEND_TIMEOUT_MS = 20_000;

/** Header yang tidak boleh diteruskan bolak-balik (hop-by-hop / milik Vercel). */
const SKIPPED_REQUEST_HEADERS = new Set([
  'host',
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'content-length',
  'accept-encoding',
  'cookie',
]);

/** Header respons backend yang aman diteruskan ke browser. */
const FORWARDED_RESPONSE_HEADERS = ['content-type', 'content-disposition', 'content-language', 'etag'];

const METHOD_WITHOUT_BODY = new Set(['GET', 'HEAD', 'OPTIONS']);

const acceptsRequestBody = (method: string): boolean => !METHOD_WITHOUT_BODY.has(method.toUpperCase());

function buildRequestHeaders(request: NextRequest): Headers {
  const headers = new Headers();
  request.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (SKIPPED_REQUEST_HEADERS.has(lower)) return;
    if (lower.startsWith('x-vercel') || lower.startsWith('x-forwarded')) return;
    if (lower.startsWith('access-control-')) return;
    headers.set(key, value);
  });
  // Tandai asal request supaya backend bisa mencatatnya kalau perlu.
  headers.set('x-forwarded-proto', 'https');
  return headers;
}

function errorResponse(message: string, status: number): NextResponse {
  return NextResponse.json({ success: false, message, data: null }, { status });
}

/**
 * Teruskan satu request ke backend Express dan kembalikan responsnya apa adanya.
 * Semua kegagalan diubah menjadi JSON `{ success, message }` agar form di
 * frontend menampilkan penyebabnya, bukan halaman error Next.js.
 */
export async function proxyToBackend(request: NextRequest, path: string[]): Promise<NextResponse> {
  let origin: string;
  try {
    origin = getBackendOrigin();
  } catch (error) {
    const message =
      error instanceof BackendConfigError
        ? error.message
        : 'Konfigurasi alamat backend tidak valid. Periksa variabel BACKEND_URL.';
    return errorResponse(message, 503);
  }

  const targetUrl = buildBackendUrl(origin, path, request.nextUrl.search);

  let body: ArrayBuffer | undefined;
  if (acceptsRequestBody(request.method)) {
    try {
      const buffer = await request.arrayBuffer();
      body = buffer.byteLength > 0 ? buffer : undefined;
    } catch {
      return errorResponse('Gagal membaca body request yang dikirim browser.', 400);
    }
  }

  let backendResponse: Response;
  try {
    backendResponse = await fetch(targetUrl, {
      method: request.method,
      headers: buildRequestHeaders(request),
      body,
      redirect: 'manual',
      cache: 'no-store',
      signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
    });
  } catch (error) {
    const timedOut = error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
    if (timedOut) {
      return errorResponse(
        `Backend di ${origin} tidak merespons dalam ${BACKEND_TIMEOUT_MS / 1000} detik. Coba lagi beberapa saat.`,
        504,
      );
    }
    return errorResponse(
      `Tidak dapat menjangkau backend di ${origin}. Pastikan server backend berjalan, alamat BACKEND_URL benar, ` +
        'dan (kalau backend di komputer sendiri) alamatnya bisa diakses publik.',
      502,
    );
  }

  const responseHeaders = new Headers();
  FORWARDED_RESPONSE_HEADERS.forEach((name) => {
    const value = backendResponse.headers.get(name);
    if (value) responseHeaders.set(name, value);
  });
  if (!responseHeaders.has('content-type')) responseHeaders.set('content-type', 'application/json; charset=utf-8');

  const payload = acceptsRequestBody(request.method) || request.method === 'GET' ? await backendResponse.arrayBuffer() : null;

  return new NextResponse(payload && payload.byteLength > 0 ? payload : null, {
    status: backendResponse.status,
    statusText: backendResponse.statusText,
    headers: responseHeaders,
  });
}
