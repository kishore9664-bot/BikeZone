<?php
require_once __DIR__ . '/config.php';
header('Content-Type: application/json');

$conn = db_connect();
if (!$conn) {
    echo json_encode(['ok' => false, 'message' => 'DB connect failed']);
    exit(1);
}

$res = $conn->query("SELECT COUNT(*) as cnt FROM information_schema.tables WHERE table_schema = '" . $conn->real_escape_string(env('DB_NAME','bikezone')) . "'");
$count = $res ? $res->fetch_assoc()['cnt'] : 0;
echo json_encode(['ok' => true, 'message' => 'DB connected', 'tables' => intval($count)]);
$conn->close();
