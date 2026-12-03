-- Jalankan sekali pada database backend API.
-- Menyimpan pesan terakhir yang sudah dibaca oleh setiap peserta percakapan.
CREATE TABLE IF NOT EXISTS chat_baca (
    percakapan_id BIGINT UNSIGNED NOT NULL,
    pengguna_id INT UNSIGNED NOT NULL,
    pesan_terakhir_id BIGINT UNSIGNED NOT NULL DEFAULT 0,
    diperbarui_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (percakapan_id, pengguna_id),
    KEY idx_chat_baca_pengguna (pengguna_id),
    CONSTRAINT fk_chat_baca_percakapan FOREIGN KEY (percakapan_id) REFERENCES chat_percakapan (id) ON DELETE CASCADE,
    CONSTRAINT fk_chat_baca_pengguna FOREIGN KEY (pengguna_id) REFERENCES pengguna (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
