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
$email = strtolower(trim($input['email'] ?? ''));
$password = $input['password'] ?? '';

if (!$email || !$password) {
    $response['message'] = 'Email and password are required to request OTP.';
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

$stmt = $conn->prepare('SELECT user_id, full_name, email, password_hash, is_active FROM users WHERE email = ? LIMIT 1');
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

$stmt->bind_result($userId, $fullName, $userEmail, $passwordHash, $isActive);
$stmt->fetch();
$stmt->close();

if (!password_verify($password, $passwordHash)) {
    $response['message'] = 'Invalid email or password.';
    echo json_encode($response);
    $conn->close();
    exit;
}

if (!$isActive) {
    $response['message'] = 'This account is not active.';
    echo json_encode($response);
    $conn->close();
    exit;
}

$createOtpTableSql = "CREATE TABLE IF NOT EXISTS email_otps (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    email VARCHAR(150) NOT NULL,
    otp VARCHAR(10) NOT NULL,
    expires_at DATETIME NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;";
$conn->query($createOtpTableSql);

try {
    $otp = strval(random_int(100000, 999999));
} catch (Exception $e) {
    $otp = strval(mt_rand(100000, 999999));
}
$expiresAt = date('Y-m-d H:i:s', time() + 600);

$stmt = $conn->prepare('INSERT INTO email_otps (user_id, email, otp, expires_at) VALUES (?, ?, ?, ?)');
$stmt->bind_param('isss', $userId, $userEmail, $otp, $expiresAt);
$stmt->execute();
$stmt->close();

$subject = 'Your BikeZone login OTP';
$message = "Hi {$fullName},\r\n\r\nUse the following one-time password to sign in to BikeZone:\r\n\r\n{$otp}\r\n\r\nThis code expires in 10 minutes. If you did not request this, please ignore this email.\r\n\r\n-Team BikeZone";
$htmlMessage = render_otp_email($fullName, $otp, 'login');

$mailSent = send_email($userEmail, $subject, $message, env('EMAIL_USER', 'no-reply@bikezone.com'), 'BikeZone', $htmlMessage);
if (!$mailSent) {
    http_response_code(500);
    $response['message'] = 'Unable to send OTP email. Please try again later.';
    echo json_encode($response);
    $conn->close();
    exit;
}

$response['success'] = true;
$response['message'] = 'An OTP has been sent to your email address. Enter it below to verify and continue signing in.';
$response['user'] = [
    'userId' => $userId,
    'fullName' => $fullName,
    'email' => $userEmail,
];
$response['verify_required'] = true;

echo json_encode($response);
$conn->close();
