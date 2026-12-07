-- Sinkronkan kategori katalog dengan nama yang tampil di APK dan dashboard admin.
-- Relasi buku/kios menggunakan spesialisasi_id, jadi pembaruan nama tidak memutus relasi.
UPDATE spesialisasi
SET nama = 'Buku Kuliah & Referensi Akademik'
WHERE nama = 'Kuliah';

UPDATE spesialisasi
SET nama = 'Kamus & Bahasa'
WHERE nama = 'Kamus';
