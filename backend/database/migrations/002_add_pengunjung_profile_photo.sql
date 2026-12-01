-- Jalankan sekali pada database Railway yang digunakan backend API.
ALTER TABLE pengguna
    ADD COLUMN foto_profil_url VARCHAR(2048) NULL AFTER password_hash,
    ADD COLUMN foto_profil_file_key VARCHAR(500) NULL AFTER foto_profil_url;
