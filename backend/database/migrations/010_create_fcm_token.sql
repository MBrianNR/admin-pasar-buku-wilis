-- Jalankan sekali pada database backend API (Railway).
-- Menyimpan token Firebase Cloud Messaging (FCM) setiap perangkat yang login,
-- supaya backend bisa mengirim notifikasi pop-up walau aplikasi sedang ditutup.
CREATE TABLE IF NOT EXISTS fcm_token (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    pengguna_id INT UNSIGNED NOT NULL,
    token VARCHAR(512) NOT NULL,
    platform VARCHAR(20) NOT NULL DEFAULT 'android',
    dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    diperbarui_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_fcm_token (token),
    KEY idx_fcm_pengguna (pengguna_id),
    CONSTRAINT fk_fcm_pengguna FOREIGN KEY (pengguna_id) REFERENCES pengguna (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
