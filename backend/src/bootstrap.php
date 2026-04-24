<?php

declare(strict_types=1);

header('Access-Control-Allow-Origin: http://localhost:5173');
header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Methods: GET,POST,OPTIONS');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

session_set_cookie_params([
    'httponly' => true,
    'secure' => false,
    'samesite' => 'Lax',
    'path' => '/',
]);

$sessionPath = __DIR__ . '/../storage/sessions';
if (!is_dir($sessionPath)) {
    mkdir($sessionPath, 0775, true);
}
session_save_path($sessionPath);

session_start();

$config = require __DIR__ . '/../config/database.php';

$dsn = sprintf(
    'mysql:host=%s;port=%d;dbname=%s;charset=%s',
    $config['host'],
    $config['port'],
    $config['database'],
    $config['charset']
);

try {
    $pdo = new PDO($dsn, $config['username'], $config['password'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);

    $ensureColumnExists = static function (PDO $pdo, string $table, string $column, string $definition) use ($config): void {
        $columnCheck = $pdo->prepare(
            'SELECT COUNT(*) AS count
             FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA = :schema_name
               AND TABLE_NAME = :table_name
               AND COLUMN_NAME = :column_name'
        );
        $columnCheck->execute([
            'schema_name' => $config['database'],
            'table_name' => $table,
            'column_name' => $column,
        ]);
        $exists = (int)($columnCheck->fetch()['count'] ?? 0) > 0;

        if (!$exists) {
            $pdo->exec(sprintf('ALTER TABLE %s ADD COLUMN %s %s', $table, $column, $definition));
        }
    };

    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS user_presence (
            user_id INT UNSIGNED PRIMARY KEY,
            last_seen DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT fk_presence_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            INDEX idx_presence_last_seen (last_seen)
        )'
    );

    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS typing_status (
            sender_id INT UNSIGNED NOT NULL,
            receiver_id INT UNSIGNED NOT NULL,
            is_typing TINYINT(1) NOT NULL DEFAULT 0,
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (sender_id, receiver_id),
            CONSTRAINT fk_typing_sender FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
            CONSTRAINT fk_typing_receiver FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE,
            INDEX idx_typing_receiver_updated (receiver_id, updated_at)
        )'
    );

    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS chat_groups (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(120) NOT NULL,
            created_by INT UNSIGNED NOT NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT fk_groups_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
        )'
    );

    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS group_members (
            group_id INT UNSIGNED NOT NULL,
            user_id INT UNSIGNED NOT NULL,
            joined_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (group_id, user_id),
            CONSTRAINT fk_group_members_group FOREIGN KEY (group_id) REFERENCES chat_groups(id) ON DELETE CASCADE,
            CONSTRAINT fk_group_members_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            INDEX idx_group_members_user (user_id)
        )'
    );

    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS group_messages (
            id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            group_id INT UNSIGNED NOT NULL,
            sender_id INT UNSIGNED NOT NULL,
            content TEXT NOT NULL,
            attachment_name VARCHAR(255) NULL,
            attachment_url VARCHAR(500) NULL,
            attachment_mime VARCHAR(120) NULL,
            attachment_size INT UNSIGNED NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT fk_group_messages_group FOREIGN KEY (group_id) REFERENCES chat_groups(id) ON DELETE CASCADE,
            CONSTRAINT fk_group_messages_sender FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
            INDEX idx_group_messages_group_time (group_id, created_at)
        )'
    );

    $ensureColumnExists($pdo, 'messages', 'attachment_name', 'VARCHAR(255) NULL AFTER content');
    $ensureColumnExists($pdo, 'messages', 'attachment_url', 'VARCHAR(500) NULL AFTER attachment_name');
    $ensureColumnExists($pdo, 'messages', 'attachment_mime', 'VARCHAR(120) NULL AFTER attachment_url');
    $ensureColumnExists($pdo, 'messages', 'attachment_size', 'INT UNSIGNED NULL AFTER attachment_mime');

    $defaultGroupStmt = $pdo->query('SELECT id FROM chat_groups WHERE name = "General" LIMIT 1');
    $defaultGroup = $defaultGroupStmt->fetch();
    if (!$defaultGroup) {
        $creatorStmt = $pdo->query('SELECT id FROM users ORDER BY id ASC LIMIT 1');
        $creator = $creatorStmt->fetch();
        if ($creator) {
            $insertGroup = $pdo->prepare('INSERT INTO chat_groups (name, created_by, created_at) VALUES ("General", :created_by, NOW())');
            $insertGroup->execute(['created_by' => (int)$creator['id']]);
            $groupId = (int)$pdo->lastInsertId();

            $addAllUsers = $pdo->prepare(
                'INSERT INTO group_members (group_id, user_id, joined_at)
                 SELECT :group_id, id, NOW() FROM users
                 ON DUPLICATE KEY UPDATE joined_at = joined_at'
            );
            $addAllUsers->execute(['group_id' => $groupId]);
        }
    }
} catch (PDOException $exception) {
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        'message' => 'Database connection failed',
        'error' => $exception->getMessage(),
    ]);
    exit;
}
