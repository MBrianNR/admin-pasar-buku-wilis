-- Hapus hanya empat kios contoh yang berasal dari seed awal.
-- Baris yang sudah ditautkan ke akun pengguna tidak disentuh.
DELETE FROM kios
WHERE pengguna_id IS NULL
  AND (
    (id = 'C-03' AND nama = 'Kios Wilis Antik 80' AND pemilik = 'Cak Suroso')
    OR (id = 'A-12' AND nama = 'Kios Pustaka Lawas' AND pemilik = 'Pak Bambang Soedjarwo')
    OR (id = 'B-07' AND nama = 'Kios Sahabat Buku' AND pemilik = 'Bu Hj. Siti Maryam')
    OR (id = 'B-19' AND nama = 'Kios Hikmah Pustaka' AND pemilik = 'Ustadz M. Fauzi')
  );
