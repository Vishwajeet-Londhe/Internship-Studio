<?php

declare(strict_types=1);

function jsonInput(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || $raw === '') {
        return [];
    }

    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function jsonResponse(int $statusCode, array $payload): void
{
    http_response_code($statusCode);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($payload);
    exit;
}

function requireAuth(): int
{
    if (!isset($_SESSION['user_id']) || !is_int($_SESSION['user_id'])) {
        jsonResponse(401, ['message' => 'Unauthorized']);
    }

    return $_SESSION['user_id'];
}
