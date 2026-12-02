-- Hubungkan kios dengan akun pengunjung dan simpan data pengajuan dari aplikasi.
ALTER TABLE kios
    MODIFY COLUMN email VARCHAR(150) NOT NULL DEFAULT '',
    ADD COLUMN pengguna_id INT UNSIGNED NULL AFTER email,
    ADD COLUMN tahun_berdiri SMALLINT UNSIGNED NULL AFTER jumlah_judul,
    ADD COLUMN jam_operasional VARCHAR(120) NULL AFTER tahun_berdiri,
    ADD COLUMN dokumen_identitas_url VARCHAR(2048) NULL AFTER jam_operasional,
    ADD COLUMN dokumen_identitas_file_key VARCHAR(500) NULL AFTER dokumen_identitas_url,
    ADD UNIQUE KEY uq_kios_pengguna (pengguna_id),
    ADD CONSTRAINT fk_kios_pengguna FOREIGN KEY (pengguna_id) REFERENCES pengguna (id)
        ON DELETE SET NULL ON UPDATE CASCADE;
