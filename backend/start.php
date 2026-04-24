<?php

// Check database connection first
$config = require __DIR__ . '/config/database.php';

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
    ]);
    echo "\n✅ DATABASE CONNECTED SUCCESSFULLY!\n\n";
} catch (PDOException $e) {
    echo "\n❌ DATABASE CONNECTION FAILED!\n";
    echo "   Error: " . $e->getMessage() . "\n\n";
    exit(1);
}
