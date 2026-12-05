ALTER TABLE chat_percakapan
    DROP FOREIGN KEY fk_chat_kios;

ALTER TABLE chat_percakapan
    ADD CONSTRAINT fk_chat_kios
    FOREIGN KEY (kios_id) REFERENCES kios (id)
    ON DELETE CASCADE ON UPDATE CASCADE;
