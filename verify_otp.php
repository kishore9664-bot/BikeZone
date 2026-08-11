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

$userId = intval($input['userId'] ?? 0);
$email = isset($input['email']) ? strtolower(trim($input['email'])) : '';
$otp = trim($input['otp'] ?? '');

if ((!$userId && !$email) || !$otp) {
    $response['message'] = 'Missing user or OTP.';
    echo json_encode($response);
    exit;
}

// connect to database
$conn = db_connect();
if (!$conn) {
    http_response_code(500);
    $response['message'] = 'Database connection failed.';
    echo json_encode($response);
    exit;
}

// if userId not provided, try to find by email
if (!$userId && $email) {
    $s = $conn->prepare('SELECT user_id FROM users WHERE email = ? LIMIT 1');
    $s->bind_param('s', $email);
    $s->execute();
    $s->store_result();
    if ($s->num_rows === 0) {
        $response['message'] = 'User not found for that email.';
        echo json_encode($response);
        $s->close();
        $conn->close();
        exit;
    }
    $s->bind_result($foundId);
    $s->fetch();
    $userId = intval($foundId);
    $s->close();
}
if ($conn->connect_error) {
    http_response_code(500);
    $response['message'] = 'Database connection failed.';
    echo json_encode($response);
    exit;
}

// find latest non-expired OTP for this user
$stmt = $conn->prepare('SELECT id, otp, expires_at FROM email_otps WHERE user_id = ? AND expires_at >= NOW() ORDER BY created_at DESC LIMIT 1');
$stmt->bind_param('i', $userId);
$stmt->execute();
$stmt->store_result();
if ($stmt->num_rows === 0) {
    $response['message'] = 'No valid OTP found or it has expired.';
    echo json_encode($response);
    $stmt->close();
    $conn->close();
    exit;
}
$stmt->bind_result($otpId, $dbOtp, $expiresAt);
$stmt->fetch();
$stmt->close();

if (!hash_equals($dbOtp, $otp)) {
    $response['message'] = 'Invalid OTP. Please check and try again.';
    echo json_encode($response);
    $conn->close();
    exit;
}

// mark user as verified
$stmt = $conn->prepare('UPDATE users SET is_verified = 1 WHERE user_id = ?');
$stmt->bind_param('i', $userId);
$ok = $stmt->execute();
$stmt->close();

// remove used otps for the user
$stmt = $conn->prepare('DELETE FROM email_otps WHERE user_id = ?');
$stmt->bind_param('i', $userId);
$stmt->execute();
$stmt->close();

if (!$ok) {
    http_response_code(500);
    $response['message'] = 'Failed to verify account.';
    echo json_encode($response);
    $conn->close();
    exit;
}

$response['success'] = true;
$response['message'] = 'Your email has been verified. You can now sign in.';

echo json_encode($response);

$conn->close();
