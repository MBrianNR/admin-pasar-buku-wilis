-- Lepaskan kios contoh A-01 sampai A-04 agar denah menampilkannya sebagai tersedia.
-- Hanya hapus kios yang belum ditautkan ke akun pengguna. Relasi katalog, spesialisasi,
-- dan percakapan terkait akan ikut terhapus melalui ON DELETE CASCADE.
DELETE FROM kios
WHERE id IN ('A-01', 'A-02', 'A-03', 'A-04')
  AND pengguna_id IS NULL;
