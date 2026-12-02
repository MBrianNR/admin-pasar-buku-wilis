-- Lepaskan stan dummy B-01 sampai B-04 agar dapat diajukan pengguna.
-- Relasi buku dan spesialisasi akan ikut terhapus melalui ON DELETE CASCADE.
DELETE FROM kios WHERE id IN ('B-01', 'B-02', 'B-03', 'B-04');
