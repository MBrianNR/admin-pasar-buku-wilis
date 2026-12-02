-- Jalankan sekali pada database backend API.
CREATE TABLE IF NOT EXISTS chat_percakapan (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    pengunjung_id INT UNSIGNED NOT NULL,
    kios_id VARCHAR(5) NOT NULL,
    dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    diperbarui_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_chat_pengunjung_kios (pengunjung_id, kios_id),
    KEY idx_chat_kios (kios_id, diperbarui_pada),
    CONSTRAINT fk_chat_pengunjung FOREIGN KEY (pengunjung_id) REFERENCES pengguna (id) ON DELETE CASCADE,
    CONSTRAINT fk_chat_kios FOREIGN KEY (kios_id) REFERENCES kios (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS chat_pesan (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    percakapan_id BIGINT UNSIGNED NOT NULL,
    pengirim_id INT UNSIGNED NOT NULL,
    isi TEXT NOT NULL,
    dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_pesan_percakapan (percakapan_id, id),
    CONSTRAINT fk_pesan_percakapan FOREIGN KEY (percakapan_id) REFERENCES chat_percakapan (id) ON DELETE CASCADE,
    CONSTRAINT fk_pesan_pengirim FOREIGN KEY (pengirim_id) REFERENCES pengguna (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
