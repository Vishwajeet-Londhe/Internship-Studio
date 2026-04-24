<?php

declare(strict_types=1);

require __DIR__ . '/../src/bootstrap.php';
require __DIR__ . '/../src/helpers.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
$path = is_string($path) ? rtrim($path, '/') : '';
$path = $path === '' ? '/' : $path;

$basePrefix = '/api';
if (str_starts_with($path, $basePrefix)) {
    $path = substr($path, strlen($basePrefix));
    $path = $path === '' ? '/' : $path;
}

$uploadDir = __DIR__ . '/uploads';
if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0775, true);
}

$mapDirectMessage = static function (array $row): array {
    return [
        'id' => (string)$row['id'],
        'senderId' => (int)$row['sender_id'],
        'receiverId' => (int)$row['receiver_id'],
        'content' => (string)$row['content'],
        'createdAt' => (string)$row['created_at'],
        'attachmentName' => $row['attachment_name'] !== null ? (string)$row['attachment_name'] : null,
        'attachmentUrl' => $row['attachment_url'] !== null ? (string)$row['attachment_url'] : null,
        'attachmentMime' => $row['attachment_mime'] !== null ? (string)$row['attachment_mime'] : null,
        'attachmentSize' => $row['attachment_size'] !== null ? (int)$row['attachment_size'] : null,
        'chatType' => 'direct',
    ];
};

$mapGroupMessage = static function (array $row): array {
    return [
        'id' => 'g_' . (string)$row['id'],
        'senderId' => (int)$row['sender_id'],
        'groupId' => (int)$row['group_id'],
        'senderName' => (string)$row['sender_name'],
        'content' => (string)$row['content'],
        'createdAt' => (string)$row['created_at'],
        'attachmentName' => $row['attachment_name'] !== null ? (string)$row['attachment_name'] : null,
        'attachmentUrl' => $row['attachment_url'] !== null ? (string)$row['attachment_url'] : null,
        'attachmentMime' => $row['attachment_mime'] !== null ? (string)$row['attachment_mime'] : null,
        'attachmentSize' => $row['attachment_size'] !== null ? (int)$row['attachment_size'] : null,
        'chatType' => 'group',
    ];
};

$buildDemoReply = static function (string $incomingMessage, string $senderName): string {
    $message = mb_strtolower(trim($incomingMessage));

    if ($message === '') {
        return sprintf('%s saw the file. Looks good from my side.', $senderName);
    }

    if (str_contains($message, 'hello') || str_contains($message, 'hi') || str_contains($message, 'hey')) {
        return sprintf('Hey! %s here. I just saw your message.', $senderName);
    }

    if (str_contains($message, 'assignment') || str_contains($message, 'sync') || str_contains($message, 'meeting')) {
        return 'Yes, I am in. Give me 10 minutes and we can sync properly.';
    }

    if (str_contains($message, 'schema') || str_contains($message, 'database') || str_contains($message, 'db')) {
        return 'I can share the database details shortly. Check the latest schema once.';
    }

    if (str_contains($message, 'thanks') || str_contains($message, 'thank you')) {
        return 'You are welcome. Happy to help.';
    }

    if (str_contains($message, '?')) {
        return 'I saw your question. Let me check and reply with the details.';
    }

    return 'Got it. I am on it and will update you shortly.';
};

if ($method === 'POST' && $path === '/auth/register') {
    $input = jsonInput();

    $name = trim((string)($input['name'] ?? ''));
    $email = strtolower(trim((string)($input['email'] ?? '')));
    $password = (string)($input['password'] ?? '');

    if ($name === '' || $email === '' || $password === '') {
        jsonResponse(422, ['message' => 'Name, email, password are required']);
    }

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        jsonResponse(422, ['message' => 'Invalid email']);
    }

    if (strlen($password) < 6) {
        jsonResponse(422, ['message' => 'Password must be at least 6 characters']);
    }

    $checkStmt = $pdo->prepare('SELECT id FROM users WHERE email = :email LIMIT 1');
    $checkStmt->execute(['email' => $email]);
    if ($checkStmt->fetch()) {
        jsonResponse(409, ['message' => 'Email already registered']);
    }

    $passwordHash = password_hash($password, PASSWORD_DEFAULT);

    $insertStmt = $pdo->prepare(
        'INSERT INTO users (name, email, password_hash, is_online, created_at) VALUES (:name, :email, :password_hash, 1, NOW())'
    );
    $insertStmt->execute([
        'name' => $name,
        'email' => $email,
        'password_hash' => $passwordHash,
    ]);

    $userId = (int)$pdo->lastInsertId();
    $_SESSION['user_id'] = $userId;

    $presenceStmt = $pdo->prepare(
        'INSERT INTO user_presence (user_id, last_seen) VALUES (:user_id, NOW())
         ON DUPLICATE KEY UPDATE last_seen = NOW()'
    );
    $presenceStmt->execute(['user_id' => $userId]);

    jsonResponse(201, [
        'user' => [
            'id' => $userId,
            'name' => $name,
            'email' => $email,
        ],
    ]);
}

if ($method === 'POST' && $path === '/auth/login') {
    $input = jsonInput();

    $email = strtolower(trim((string)($input['email'] ?? '')));
    $password = (string)($input['password'] ?? '');

    if ($email === '' || $password === '') {
        jsonResponse(422, ['message' => 'Email and password are required']);
    }

    $stmt = $pdo->prepare('SELECT id, name, email, password_hash FROM users WHERE email = :email LIMIT 1');
    $stmt->execute(['email' => $email]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($password, (string)$user['password_hash'])) {
        jsonResponse(401, ['message' => 'Invalid email or password']);
    }

    $_SESSION['user_id'] = (int)$user['id'];

    $presenceStmt = $pdo->prepare(
        'INSERT INTO user_presence (user_id, last_seen) VALUES (:user_id, NOW())
         ON DUPLICATE KEY UPDATE last_seen = NOW()'
    );
    $presenceStmt->execute(['user_id' => (int)$user['id']]);

    $onlineStmt = $pdo->prepare('UPDATE users SET is_online = 1 WHERE id = :id');
    $onlineStmt->execute(['id' => (int)$user['id']]);

    jsonResponse(200, [
        'user' => [
            'id' => (int)$user['id'],
            'name' => (string)$user['name'],
            'email' => (string)$user['email'],
        ],
    ]);
}

if ($method === 'POST' && $path === '/auth/logout') {
    if (isset($_SESSION['user_id']) && is_int($_SESSION['user_id'])) {
        $stmt = $pdo->prepare('UPDATE users SET is_online = 0 WHERE id = :id');
        $stmt->execute(['id' => $_SESSION['user_id']]);
    }

    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $params['path'], '', false, true);
    }
    session_destroy();

    jsonResponse(200, ['message' => 'Logged out']);
}

if ($method === 'GET' && $path === '/auth/me') {
    $userId = requireAuth();

    $stmt = $pdo->prepare('SELECT id, name, email FROM users WHERE id = :id LIMIT 1');
    $stmt->execute(['id' => $userId]);
    $user = $stmt->fetch();

    if (!$user) {
        jsonResponse(404, ['message' => 'User not found']);
    }

    jsonResponse(200, [
        'user' => [
            'id' => (int)$user['id'],
            'name' => (string)$user['name'],
            'email' => (string)$user['email'],
        ],
    ]);
}

if ($method === 'POST' && $path === '/uploads') {
    requireAuth();

    if (!isset($_FILES['file']) || !is_array($_FILES['file'])) {
        jsonResponse(422, ['message' => 'File is required']);
    }

    $file = $_FILES['file'];
    if ((int)($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        jsonResponse(422, ['message' => 'Failed to upload file']);
    }

    $size = (int)($file['size'] ?? 0);
    if ($size <= 0 || $size > 8 * 1024 * 1024) {
        jsonResponse(422, ['message' => 'File must be between 1 byte and 8 MB']);
    }

    $originalName = (string)($file['name'] ?? 'file');
    $safeName = preg_replace('/[^A-Za-z0-9._-]/', '_', $originalName) ?: 'file';
    $ext = pathinfo($safeName, PATHINFO_EXTENSION);
    $storedName = uniqid('upload_', true) . ($ext !== '' ? '.' . $ext : '');
    $targetPath = $uploadDir . DIRECTORY_SEPARATOR . $storedName;

    if (!move_uploaded_file((string)$file['tmp_name'], $targetPath)) {
        jsonResponse(500, ['message' => 'Could not store uploaded file']);
    }

    $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
    $host = (string)($_SERVER['HTTP_HOST'] ?? 'localhost:8000');
    $fileUrl = sprintf('%s://%s/uploads/%s', $scheme, $host, rawurlencode($storedName));

    jsonResponse(201, [
        'file' => [
            'name' => $safeName,
            'url' => $fileUrl,
            'mime' => (string)($file['type'] ?? 'application/octet-stream'),
            'size' => $size,
        ],
    ]);
}

if ($method === 'GET' && $path === '/users') {
    $currentUserId = requireAuth();

    $stmt = $pdo->prepare(
        'SELECT u.id, u.name, u.email, u.is_online, p.last_seen,
                (u.is_online = 1 AND p.last_seen IS NOT NULL
                 AND p.last_seen >= (NOW() - INTERVAL 45 SECOND)) AS is_online_live
         FROM users u
         LEFT JOIN user_presence p ON p.user_id = u.id
         WHERE u.id != :id
         ORDER BY u.name ASC'
    );
    $stmt->execute(['id' => $currentUserId]);
    $users = array_map(static function (array $row): array {
        return [
            'id' => (int)$row['id'],
            'name' => (string)$row['name'],
            'email' => (string)$row['email'],
            'isOnline' => (bool)$row['is_online_live'],
            'lastSeen' => $row['last_seen'] !== null ? (string)$row['last_seen'] : null,
        ];
    }, $stmt->fetchAll());

    jsonResponse(200, ['users' => $users]);
}

if ($method === 'GET' && $path === '/groups') {
    $currentUserId = requireAuth();

    $stmt = $pdo->prepare(
        'SELECT g.id, g.name, g.created_at, COUNT(gm2.user_id) AS member_count
         FROM chat_groups g
         INNER JOIN group_members gm ON gm.group_id = g.id AND gm.user_id = :current_user_id
         LEFT JOIN group_members gm2 ON gm2.group_id = g.id
         GROUP BY g.id, g.name, g.created_at
         ORDER BY g.name ASC'
    );
    $stmt->execute(['current_user_id' => $currentUserId]);

    $groups = array_map(static function (array $row): array {
        return [
            'id' => (int)$row['id'],
            'name' => (string)$row['name'],
            'memberCount' => (int)$row['member_count'],
            'createdAt' => (string)$row['created_at'],
        ];
    }, $stmt->fetchAll());

    jsonResponse(200, ['groups' => $groups]);
}

if ($method === 'POST' && $path === '/groups') {
    $currentUserId = requireAuth();
    $input = jsonInput();

    $name = trim((string)($input['name'] ?? ''));
    $memberIdsRaw = is_array($input['memberIds'] ?? null) ? $input['memberIds'] : [];

    if ($name === '' || mb_strlen($name) > 120) {
        jsonResponse(422, ['message' => 'Group name must be between 1 and 120 characters']);
    }

    $memberIds = array_values(array_unique(array_map(static fn($id): int => (int)$id, $memberIdsRaw)));
    $memberIds[] = $currentUserId;
    $memberIds = array_values(array_unique(array_filter($memberIds, static fn(int $id): bool => $id > 0)));

    if (count($memberIds) < 2) {
        jsonResponse(422, ['message' => 'Group must include at least 2 members']);
    }

    $insertGroup = $pdo->prepare(
        'INSERT INTO chat_groups (name, created_by, created_at) VALUES (:name, :created_by, NOW())'
    );
    $insertGroup->execute([
        'name' => $name,
        'created_by' => $currentUserId,
    ]);
    $groupId = (int)$pdo->lastInsertId();

    $insertMember = $pdo->prepare(
        'INSERT INTO group_members (group_id, user_id, joined_at) VALUES (:group_id, :user_id, NOW())'
    );
    foreach ($memberIds as $memberId) {
        $insertMember->execute([
            'group_id' => $groupId,
            'user_id' => $memberId,
        ]);
    }

    jsonResponse(201, [
        'group' => [
            'id' => $groupId,
            'name' => $name,
            'memberCount' => count($memberIds),
        ],
    ]);
}

if ($method === 'GET' && preg_match('#^/groups/(\d+)/messages$#', $path, $matches) === 1) {
    $currentUserId = requireAuth();
    $groupId = (int)$matches[1];

    $membershipCheck = $pdo->prepare(
        'SELECT 1 FROM group_members WHERE group_id = :group_id AND user_id = :user_id LIMIT 1'
    );
    $membershipCheck->execute([
        'group_id' => $groupId,
        'user_id' => $currentUserId,
    ]);
    if (!$membershipCheck->fetch()) {
        jsonResponse(403, ['message' => 'Not a member of this group']);
    }

    $stmt = $pdo->prepare(
        'SELECT gm.id, gm.group_id, gm.sender_id, u.name AS sender_name,
                gm.content, gm.attachment_name, gm.attachment_url, gm.attachment_mime, gm.attachment_size, gm.created_at
         FROM group_messages gm
         INNER JOIN users u ON u.id = gm.sender_id
         WHERE gm.group_id = :group_id
         ORDER BY gm.created_at ASC'
    );
    $stmt->execute(['group_id' => $groupId]);

    $messages = array_map($mapGroupMessage, $stmt->fetchAll());
    jsonResponse(200, ['messages' => $messages]);
}

if ($method === 'POST' && preg_match('#^/groups/(\d+)/messages$#', $path, $matches) === 1) {
    $senderId = requireAuth();
    $groupId = (int)$matches[1];
    $input = jsonInput();

    $content = trim((string)($input['content'] ?? ''));
    $attachmentName = trim((string)($input['attachmentName'] ?? ''));
    $attachmentUrl = trim((string)($input['attachmentUrl'] ?? ''));
    $attachmentMime = trim((string)($input['attachmentMime'] ?? ''));
    $attachmentSize = (int)($input['attachmentSize'] ?? 0);
    $hasAttachment = $attachmentUrl !== '';

    if ($content === '' && !$hasAttachment) {
        jsonResponse(422, ['message' => 'content or attachment is required']);
    }

    $membershipCheck = $pdo->prepare(
        'SELECT 1 FROM group_members WHERE group_id = :group_id AND user_id = :user_id LIMIT 1'
    );
    $membershipCheck->execute([
        'group_id' => $groupId,
        'user_id' => $senderId,
    ]);
    if (!$membershipCheck->fetch()) {
        jsonResponse(403, ['message' => 'Not a member of this group']);
    }

    if (!$hasAttachment) {
        $attachmentName = '';
        $attachmentMime = '';
        $attachmentSize = 0;
    }

    $insertStmt = $pdo->prepare(
        'INSERT INTO group_messages (
            group_id, sender_id, content, attachment_name, attachment_url, attachment_mime, attachment_size, created_at
         ) VALUES (
            :group_id, :sender_id, :content, :attachment_name, :attachment_url, :attachment_mime, :attachment_size, NOW()
         )'
    );
    $insertStmt->execute([
        'group_id' => $groupId,
        'sender_id' => $senderId,
        'content' => $content,
        'attachment_name' => $hasAttachment ? $attachmentName : null,
        'attachment_url' => $hasAttachment ? $attachmentUrl : null,
        'attachment_mime' => $hasAttachment ? $attachmentMime : null,
        'attachment_size' => $hasAttachment ? $attachmentSize : null,
    ]);

    jsonResponse(201, ['message' => 'Group message sent']);
}

if ($method === 'POST' && $path === '/presence/heartbeat') {
    $userId = requireAuth();

    $presenceStmt = $pdo->prepare(
        'INSERT INTO user_presence (user_id, last_seen) VALUES (:user_id, NOW())
         ON DUPLICATE KEY UPDATE last_seen = NOW()'
    );
    $presenceStmt->execute(['user_id' => $userId]);

    $onlineStmt = $pdo->prepare('UPDATE users SET is_online = 1 WHERE id = :id');
    $onlineStmt->execute(['id' => $userId]);

    jsonResponse(200, ['ok' => true]);
}

if ($method === 'POST' && $path === '/typing') {
    $senderId = requireAuth();
    $input = jsonInput();

    $receiverId = (int)($input['receiverId'] ?? 0);
    $isTyping = filter_var($input['isTyping'] ?? false, FILTER_VALIDATE_BOOL);

    if ($receiverId <= 0 || $receiverId === $senderId) {
        jsonResponse(422, ['message' => 'Valid receiverId is required']);
    }

    $existsStmt = $pdo->prepare('SELECT id FROM users WHERE id = :id LIMIT 1');
    $existsStmt->execute(['id' => $receiverId]);
    if (!$existsStmt->fetch()) {
        jsonResponse(404, ['message' => 'Receiver not found']);
    }

    if ($isTyping) {
        $typingStmt = $pdo->prepare(
            'INSERT INTO typing_status (sender_id, receiver_id, is_typing, updated_at)
             VALUES (:sender_id, :receiver_id, 1, NOW())
             ON DUPLICATE KEY UPDATE is_typing = 1, updated_at = NOW()'
        );
        $typingStmt->execute([
            'sender_id' => $senderId,
            'receiver_id' => $receiverId,
        ]);
    } else {
        $typingStmt = $pdo->prepare(
            'DELETE FROM typing_status WHERE sender_id = :sender_id AND receiver_id = :receiver_id'
        );
        $typingStmt->execute([
            'sender_id' => $senderId,
            'receiver_id' => $receiverId,
        ]);
    }

    jsonResponse(200, ['ok' => true]);
}

if ($method === 'GET' && preg_match('#^/typing/(\d+)$#', $path, $matches) === 1) {
    $currentUserId = requireAuth();
    $otherUserId = (int)$matches[1];

    $stmt = $pdo->prepare(
        'SELECT is_typing
         FROM typing_status
         WHERE sender_id = :other_user_id
           AND receiver_id = :current_user_id
           AND is_typing = 1
           AND updated_at >= (NOW() - INTERVAL 8 SECOND)
         LIMIT 1'
    );
    $stmt->execute([
        'other_user_id' => $otherUserId,
        'current_user_id' => $currentUserId,
    ]);

    jsonResponse(200, ['isTyping' => (bool)$stmt->fetch()]);
}

if ($method === 'GET' && preg_match('#^/messages/stream/(\d+)$#', $path, $matches) === 1) {
    $currentUserId = requireAuth();
    $otherUserId = (int)$matches[1];

    if (session_status() === PHP_SESSION_ACTIVE) {
        session_write_close();
    }

    header('Content-Type: text/event-stream');
    header('Cache-Control: no-cache');
    header('Connection: keep-alive');
    header('X-Accel-Buffering: no');

    ignore_user_abort(true);
    set_time_limit(0);

    $lastSeenId = 0;
    $seedStmt = $pdo->prepare(
        'SELECT id
         FROM messages
         WHERE (sender_id = :currentUserId AND receiver_id = :otherUserId)
            OR (sender_id = :otherUserId AND receiver_id = :currentUserId)
         ORDER BY id DESC
         LIMIT 1'
    );
    $seedStmt->execute([
        'currentUserId' => $currentUserId,
        'otherUserId' => $otherUserId,
    ]);
    $seedRow = $seedStmt->fetch();
    if ($seedRow) {
        $lastSeenId = (int)$seedRow['id'];
    }

    $heartbeatAt = time();

    while (!connection_aborted()) {
        $stmt = $pdo->prepare(
                        'SELECT id, sender_id, receiver_id, content,
                                        attachment_name, attachment_url, attachment_mime, attachment_size,
                                        created_at
             FROM messages
             WHERE id > :lastSeenId
               AND ((sender_id = :currentUserId AND receiver_id = :otherUserId)
                    OR (sender_id = :otherUserId AND receiver_id = :currentUserId))
             ORDER BY id ASC'
        );
        $stmt->execute([
            'lastSeenId' => $lastSeenId,
            'currentUserId' => $currentUserId,
            'otherUserId' => $otherUserId,
        ]);

        $rows = $stmt->fetchAll();
        foreach ($rows as $row) {
            $lastSeenId = (int)$row['id'];
            $payload = [
                'message' => $mapDirectMessage($row),
            ];

            echo "event: message\n";
            echo 'data: ' . json_encode($payload) . "\n\n";
        }

        if (time() - $heartbeatAt >= 15) {
            echo ": heartbeat\n\n";
            $heartbeatAt = time();
        }

        if (function_exists('ob_get_level') && ob_get_level() > 0) {
            @ob_flush();
        }
        flush();
        usleep(1000000);
    }

    exit;
}

if ($method === 'GET' && preg_match('#^/messages/(\d+)$#', $path, $matches) === 1) {
    $currentUserId = requireAuth();
    $otherUserId = (int)$matches[1];

    $stmt = $pdo->prepare(
        'SELECT id, sender_id, receiver_id, content,
            attachment_name, attachment_url, attachment_mime, attachment_size,
            created_at
         FROM messages
         WHERE (sender_id = :currentUserId AND receiver_id = :otherUserId)
            OR (sender_id = :otherUserId AND receiver_id = :currentUserId)
         ORDER BY created_at ASC'
    );
    $stmt->execute([
        'currentUserId' => $currentUserId,
        'otherUserId' => $otherUserId,
    ]);

    $messages = array_map($mapDirectMessage, $stmt->fetchAll());

    jsonResponse(200, ['messages' => $messages]);
}

if ($method === 'POST' && $path === '/messages') {
    $senderId = requireAuth();
    $input = jsonInput();

    $receiverId = (int)($input['receiverId'] ?? 0);
    $content = trim((string)($input['content'] ?? ''));
    $attachmentName = trim((string)($input['attachmentName'] ?? ''));
    $attachmentUrl = trim((string)($input['attachmentUrl'] ?? ''));
    $attachmentMime = trim((string)($input['attachmentMime'] ?? ''));
    $attachmentSize = (int)($input['attachmentSize'] ?? 0);
    $hasAttachment = $attachmentUrl !== '';

    if ($receiverId <= 0 || ($content === '' && !$hasAttachment)) {
        jsonResponse(422, ['message' => 'receiverId and content or attachment are required']);
    }

    if (mb_strlen($content) > 1000) {
        jsonResponse(422, ['message' => 'Message must be 1000 characters or less']);
    }

    if (!$hasAttachment) {
        $attachmentName = '';
        $attachmentMime = '';
        $attachmentSize = 0;
    }

    $insertStmt = $pdo->prepare(
        'INSERT INTO messages (
            sender_id, receiver_id, content, attachment_name, attachment_url, attachment_mime, attachment_size, created_at
         ) VALUES (
            :sender_id, :receiver_id, :content, :attachment_name, :attachment_url, :attachment_mime, :attachment_size, NOW()
         )'
    );
    $insertStmt->execute([
        'sender_id' => $senderId,
        'receiver_id' => $receiverId,
        'content' => $content,
        'attachment_name' => $hasAttachment ? $attachmentName : null,
        'attachment_url' => $hasAttachment ? $attachmentUrl : null,
        'attachment_mime' => $hasAttachment ? $attachmentMime : null,
        'attachment_size' => $hasAttachment ? $attachmentSize : null,
    ]);

    $typingStmt = $pdo->prepare(
        'DELETE FROM typing_status WHERE sender_id = :sender_id AND receiver_id = :receiver_id'
    );
    $typingStmt->execute([
        'sender_id' => $senderId,
        'receiver_id' => $receiverId,
    ]);

    jsonResponse(201, ['message' => 'Message sent']);
}

if ($method === 'POST' && $path === '/messages/demo-reply') {
    $currentUserId = requireAuth();
    $input = jsonInput();

    $senderId = (int)($input['senderId'] ?? 0);
    $originalContent = trim((string)($input['originalContent'] ?? ''));

    if ($senderId <= 0 || $senderId === $currentUserId) {
        jsonResponse(422, ['message' => 'A valid demo sender is required']);
    }

    $senderStmt = $pdo->prepare('SELECT id, name, email FROM users WHERE id = :id LIMIT 1');
    $senderStmt->execute(['id' => $senderId]);
    $sender = $senderStmt->fetch();

    if (!$sender) {
        jsonResponse(404, ['message' => 'Demo sender not found']);
    }

    $allowedDemoIds = [1, 2, 3, 4];
    if (!in_array((int)$sender['id'], $allowedDemoIds, true)) {
        jsonResponse(403, ['message' => 'Demo replies are only available for sample users']);
    }

    usleep(1200000);

    $insertStmt = $pdo->prepare(
        'INSERT INTO messages (
            sender_id, receiver_id, content, created_at
         ) VALUES (
            :sender_id, :receiver_id, :content, NOW()
         )'
    );
    $insertStmt->execute([
        'sender_id' => $senderId,
        'receiver_id' => $currentUserId,
        'content' => $buildDemoReply($originalContent, (string)$sender['name']),
    ]);

    jsonResponse(201, ['message' => 'Demo reply delivered']);
}

jsonResponse(404, ['message' => 'Route not found']);
