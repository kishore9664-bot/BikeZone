<?php
require_once __DIR__ . '/config.php';

$email = $argv[1] ?? 'testuser@bikezone.test';
$password = $argv[2] ?? 'Test@1234';
$fullName = $argv[3] ?? 'Test User';

$conn = db_connect();
if (!$conn) {
    fwrite(STDERR, "DB connect failed\n");
    exit(1);
}

$stmt = $conn->prepare('SELECT user_id FROM users WHERE email = ? LIMIT 1');
$stmt->bind_param('s', $email);
$stmt->execute();
$stmt->store_result();
if ($stmt->num_rows > 0) {
    echo "User already exists: $email\n";
    $stmt->close();
    $conn->close();
    exit(0);
}
$stmt->close();

$passwordHash = password_hash($password, PASSWORD_DEFAULT);
$createdAt = date('Y-m-d H:i:s');

$stmt = $conn->prepare('INSERT INTO users (full_name, email, phone, password_hash, is_verified, created_at) VALUES (?, ?, ?, ?, 1, ?)');
$phone = '';
$stmt->bind_param('sssss', $fullName, $email, $phone, $passwordHash, $createdAt);
$ok = $stmt->execute();
if (!$ok) {
    fwrite(STDERR, "Failed to create user: " . $stmt->error . "\n");
    $stmt->close();
    $conn->close();
    exit(1);
}

echo "Created user: $email with password $password\n";
$stmt->close();
$conn->close();
exit(0);
