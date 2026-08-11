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
$fullName = trim($input['fullName'] ?? '');
$email = strtolower(trim($input['email'] ?? ''));
$phone = trim($input['phone'] ?? '');
$password = $input['password'] ?? '';
$confirmPassword = $input['confirmPassword'] ?? '';

if (!$fullName || !$email || !$phone || !$password || !$confirmPassword) {
    $response['message'] = 'All fields are required.';
    echo json_encode($response);
    exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $response['message'] = 'Invalid email address.';
    echo json_encode($response);
    exit;
}

if ($password !== $confirmPassword) {
    $response['message'] = 'Passwords do not match.';
    echo json_encode($response);
    exit;
}

if (strlen($password) < 8) {
    $response['message'] = 'Password must be at least 8 characters.';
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

$stmt = $conn->prepare('SELECT user_id FROM users WHERE email = ?');
$stmt->bind_param('s', $email);
$stmt->execute();
$stmt->store_result();
if ($stmt->num_rows > 0) {
    $response['message'] = 'Email already registered.';
    echo json_encode($response);
    $stmt->close();
    $conn->close();
    exit;
}
$stmt->close();

// store user with unverified status
$passwordHash = password_hash($password, PASSWORD_DEFAULT);
$createdAt = date('Y-m-d H:i:s');

$stmt = $conn->prepare('INSERT INTO users (full_name, email, phone, password_hash, is_verified, created_at) VALUES (?, ?, ?, ?, 0, ?)');
$stmt->bind_param('sssss', $fullName, $email, $phone, $passwordHash, $createdAt);
$success = $stmt->execute();

if (!$success) {
    http_response_code(500);
    $response['message'] = 'Failed to create account.';
    echo json_encode($response);
    $stmt->close();
    $conn->close();
    exit;
}

$userId = $stmt->insert_id;
$stmt->close();

// ensure OTP table exists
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

// generate OTP and store it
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

// send OTP email (branded HTML with plain-text fallback)
$subject = 'Welcome to BikeZone — verify your account';
$message = "Hi $fullName,\r\n\r\nThanks for joining BikeZone! Use the following One-Time Password (OTP) to verify your account:\r\n\r\n$otp\r\n\r\nThis code will expire in 10 minutes. If you did not request this, please ignore this email.\r\n\r\n-Team BikeZone";
$htmlMessage = render_otp_email($fullName, $otp, 'signup');
$mailSent = send_email($email, $subject, $message, env('EMAIL_USER', 'no-reply@bikezone.com'), 'BikeZone', $htmlMessage);
if (!$mailSent) {
    http_response_code(500);
    $response['message'] = 'Unable to send verification email. Please try again later.';
    echo json_encode($response);
    $conn->close();
    exit;
}

$response['success'] = true;
$response['message'] = 'An OTP has been sent to your email address. Please enter it to verify your account.';
$response['user'] = ['userId' => $userId, 'fullName' => $fullName, 'email' => $email];
$response['verify_required'] = true;

echo json_encode($response);

$conn->close();
