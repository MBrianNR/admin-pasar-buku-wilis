-- Jalankan sekali pada database backend API.
-- Topik yang dibuat aplikasi tetap masuk antrean moderasi forum admin.
ALTER TABLE forum_post
    ADD COLUMN pengunjung_id INT UNSIGNED NULL AFTER username,
    ADD KEY idx_forum_pengunjung_status (pengunjung_id, status),
    ADD CONSTRAINT fk_forum_pengunjung FOREIGN KEY (pengunjung_id) REFERENCES pengguna (id)
        ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE forum_balasan (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    forum_post_id INT UNSIGNED NOT NULL,
    pengunjung_id INT UNSIGNED NOT NULL,
    isi TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_forum_balasan_post (forum_post_id, id),
    CONSTRAINT fk_forum_balasan_post FOREIGN KEY (forum_post_id) REFERENCES forum_post (id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_forum_balasan_pengunjung FOREIGN KEY (pengunjung_id) REFERENCES pengguna (id)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
