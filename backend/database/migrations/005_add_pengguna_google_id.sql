-- Jalankan sekali pada database yang digunakan backend API.
-- google_id = ID akun Google (claim "sub"); NULL untuk akun email biasa.
ALTER TABLE pengguna
    ADD COLUMN google_id VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NULL AFTER password_hash,
    ADD UNIQUE KEY uq_pengguna_google_id (google_id);
