-- Jalankan satu kali setelah database utama dibuat.
USE db_peminjaman_barang;

CREATE TABLE IF NOT EXISTS api_tokens (
    id_token INT AUTO_INCREMENT PRIMARY KEY,
    id_user INT NOT NULL,
    token_hash CHAR(64) NOT NULL UNIQUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at DATETIME NOT NULL,
    CONSTRAINT fk_api_tokens_user FOREIGN KEY (id_user)
        REFERENCES users(id_user) ON UPDATE CASCADE ON DELETE CASCADE,
    INDEX idx_api_tokens_expiry (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Catatan: data login sampel menggunakan SHA2('password',256).
-- Login pertama melalui API akan memverifikasi SHA-256 lama lalu
-- otomatis mengubahnya menjadi password_hash() yang aman.
