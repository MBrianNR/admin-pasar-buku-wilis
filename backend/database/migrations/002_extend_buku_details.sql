-- Detail buku agar form Admin selaras dengan form Tambah Buku di aplikasi.
-- Migration aditif: data buku yang sudah ada tetap dipertahankan.
ALTER TABLE buku
    ADD COLUMN deskripsi TEXT NULL AFTER cover_file_key,
    ADD COLUMN penerbit VARCHAR(150) NULL AFTER deskripsi,
    ADD COLUMN tahun_terbit SMALLINT UNSIGNED NULL AFTER penerbit,
    ADD COLUMN kondisi_fisik VARCHAR(100) NULL AFTER tahun_terbit,
    ADD COLUMN jumlah_halaman INT UNSIGNED NULL AFTER kondisi_fisik,
    ADD COLUMN foto_tambahan_urls JSON NULL AFTER jumlah_halaman,
    ADD COLUMN foto_tambahan_file_keys JSON NULL AFTER foto_tambahan_urls;
