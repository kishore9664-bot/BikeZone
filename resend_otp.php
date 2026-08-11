<?php
header('Content-Type: application/json');
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/mailer.php';
require_once __DIR__ . '/email_templates.php';

$response = ['success' => false, 'message' => 'Unknown error'];

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    $response['message'] = 'Method not allowed';
    echo json_encode($response);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);
$userId = intval($input['userId'] ?? 0);
$emailInput = isset($input['email']) ? strtolower(trim($input['email'])) : '';

if (!$userId && !$emailInput) {
    $response['message'] = 'Missing user identifier or email.';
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

// get user email and name (by id or email)
if ($userId) {
    $stmt = $conn->prepare('SELECT email, full_name FROM users WHERE user_id = ?');
    $stmt->bind_param('i', $userId);
} else {
    $stmt = $conn->prepare('SELECT user_id, email, full_name FROM users WHERE email = ? LIMIT 1');
    $stmt->bind_param('s', $emailInput);
}
$stmt->execute();
$stmt->store_result();
if ($stmt->num_rows === 0) {
    $response['message'] = 'User not found.';
    echo json_encode($response);
    $stmt->close();
    $conn->close();
    exit;
}
if ($userId) {
    $stmt->bind_result($email, $fullName);
    $stmt->fetch();
} else {
    $stmt->bind_result($foundId, $email, $fullName);
    $stmt->fetch();
    $userId = intval($foundId);
}
 $stmt->close();

// rate limit: require at least 60 seconds since last OTP
$stmt = $conn->prepare('SELECT created_at FROM email_otps WHERE user_id = ? ORDER BY created_at DESC LIMIT 1');
$stmt->bind_param('i', $userId);
$stmt->execute();
$stmt->store_result();
$allow = true;
if ($stmt->num_rows > 0) {
    $stmt->bind_result($lastCreatedAt);
    $stmt->fetch();
    $lastTs = strtotime($lastCreatedAt);
    if (time() - $lastTs < 60) {
        $allow = false;
    }
}
$stmt->close();

if (!$allow) {
    $response['message'] = 'Please wait a moment before requesting another OTP.';
    echo json_encode($response);
    $conn->close();
    exit;
}

// generate new OTP
try {
    $otp = strval(random_int(100000, 999999));
} catch (Exception $e) {
    $otp = strval(mt_rand(100000, 999999));
}
$expiresAt = date('Y-m-d H:i:s', time() + 600); // 10 minutes

$stmt = $conn->prepare('INSERT INTO email_otps (user_id, email, otp, expires_at) VALUES (?, ?, ?, ?)');
$stmt->bind_param('isss', $userId, $email, $otp, $expiresAt);
$stmt->execute();
$stmt->close();

// send OTP email
$subject = 'Your BikeZone verification code (resend)';
$message = "Hi $fullName,\r\n\r\nA new One-Time Password (OTP) was requested for your BikeZone account:\r\n\r\n$otp\r\n\r\nThis code will expire in 10 minutes. If you did not request this, please ignore this email.\r\n\r\n-Team BikeZone";
$htmlMessage = render_otp_email($fullName, $otp, 'resend');
$mailSent = send_email($email, $subject, $message, env('EMAIL_USER', 'no-reply@bikezone.com'), 'BikeZone', $htmlMessage);
if (!$mailSent) {
    http_response_code(500);
    $response['message'] = 'Unable to send OTP email. Please try again later.';
    echo json_encode($response);
    $conn->close();
    exit;
}

$response['success'] = true;
$response['message'] = 'A new OTP has been sent to your email address.';

echo json_encode($response);

$conn->close();
