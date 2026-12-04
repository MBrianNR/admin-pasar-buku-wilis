ALTER TABLE kios
    ADD COLUMN status_operasional ENUM('buka', 'tutup_sementara', 'tutup')
    NOT NULL DEFAULT 'buka' AFTER status;

UPDATE kios
SET status_operasional = 'tutup_sementara'
WHERE status = 'tutup';
