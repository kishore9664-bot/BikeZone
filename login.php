<?php
header('Content-Type: application/json');
require_once __DIR__ . '/config.php';

$response = ['success' => false, 'message' => 'Unknown error'];

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    $response['message'] = 'Method not allowed';
    echo json_encode($response);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);
$email = strtolower(trim($input['email'] ?? ''));
$password = $input['password'] ?? '';

if (!$email || !$password) {
    $response['message'] = 'Email and password are required.';
    echo json_encode($response);
    exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $response['message'] = 'Invalid email address.';
    echo json_encode($response);
    exit;
}

$conn = db_connect();
if (!$conn) {
    http_response_code(500);
    $response['message'] = 'Database connection failed.';
    echo json_encode($response);
    exit;
}

$stmt = $conn->prepare('SELECT user_id, full_name, email, password_hash FROM users WHERE email = ? AND is_active = 1');
$stmt->bind_param('s', $email);
$stmt->execute();
$stmt->store_result();
if ($stmt->num_rows === 0) {
    $response['message'] = 'Invalid email or password.';
    echo json_encode($response);
    $stmt->close();
    $conn->close();
    exit;
}

$stmt->bind_result($userId, $fullName, $userEmail, $passwordHash);
$stmt->fetch();
if (!password_verify($password, $passwordHash)) {
    $response['message'] = 'Invalid email or password.';
    echo json_encode($response);
    $stmt->close();
    $conn->close();
    exit;
}

$stmt->close();
$conn->close();

$response['success'] = true;
$response['message'] = 'Login successful.';
$response['user'] = ['userId' => $userId, 'fullName' => $fullName, 'email' => $userEmail];

echo json_encode($response);
