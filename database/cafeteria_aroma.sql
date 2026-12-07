CREATE DATABASE IF NOT EXISTS cafeteria_aroma
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE cafeteria_aroma;

-- 1. Administradores (autenticação e autorização)
CREATE TABLE IF NOT EXISTS administradores (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  senha_hash VARCHAR(255) NOT NULL,
  ativo TINYINT(1) NOT NULL DEFAULT 1,
  criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Reservas de mesas (CRUD principal)
CREATE TABLE IF NOT EXISTS reservas (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  codigo_acompanhamento VARCHAR(16) NOT NULL UNIQUE,
  nome_cliente VARCHAR(120) NOT NULL,
  email_cliente VARCHAR(160) NOT NULL,
  telefone_cliente VARCHAR(20) NOT NULL,
  data_reserva DATE NOT NULL,
  hora_reserva TIME NOT NULL,
  quantidade_pessoas VARCHAR(10) NOT NULL,
  observacoes VARCHAR(200) DEFAULT NULL,
  status ENUM('pendente', 'aceita', 'recusada', 'cancelada') NOT NULL DEFAULT 'pendente',
  mensagem_resposta TEXT DEFAULT NULL,
  admin_id INT UNSIGNED DEFAULT NULL,
  respondido_em DATETIME DEFAULT NULL,
  criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_reservas_admin
    FOREIGN KEY (admin_id) REFERENCES administradores(id)
    ON DELETE SET NULL
    ON UPDATE CASCADE,
  INDEX idx_reservas_data_hora (data_reserva, hora_reserva),
  INDEX idx_reservas_status (status),
  INDEX idx_reservas_email (email_cliente)
) ENGINE=InnoDB;

-- 3. Mensagens de contato (opcional, para ligar contato.html / contato.php ao banco)
CREATE TABLE IF NOT EXISTS mensagens_contato (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL,
  mensagem TEXT NOT NULL,
  lida TINYINT(1) NOT NULL DEFAULT 0,
  criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Administrador inicial de exemplo para testes locais, o hash abaixo corresponde a "Admin@123")
INSERT INTO administradores (nome, email, senha_hash)
VALUES (
  'Administrador Aroma',
  'admin@cafeteriaaroma.com.br',
  '$2y$10$DX6miMxFsePY9f1k/EQcQetYG8Ah3tNsd5M5Bq7FZl.Zsy9BpKXFW'
)
ON DUPLICATE KEY UPDATE nome = VALUES(nome), senha_hash = VALUES(senha_hash);