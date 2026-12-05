ALTER TABLE kios
    ADD COLUMN foto_toko_url VARCHAR(2048) NULL AFTER jam_operasional,
    ADD COLUMN foto_toko_file_key VARCHAR(500) NULL AFTER foto_toko_url;
