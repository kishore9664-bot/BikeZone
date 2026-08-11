<?php
header('Content-Type: application/json');
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/mailer.php';

$response = ['success' => false, 'message' => 'Unknown error'];

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    $response['message'] = 'Method not allowed';
    echo json_encode($response);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);
$email = strtolower(trim($input['email'] ?? ''));

if (!$email) {
    $response['message'] = 'Email is required.';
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

$stmt = $conn->prepare('SELECT full_name FROM users WHERE email = ? AND is_active = 1');
$stmt->bind_param('s', $email);
$stmt->execute();
$stmt->store_result();
if ($stmt->num_rows === 0) {
    $response['message'] = 'No account found with that email address.';
    echo json_encode($response);
    $stmt->close();
    $conn->close();
    exit;
}

$stmt->bind_result($fullName);
$stmt->fetch();
$stmt->close();
$conn->close();

$subject = 'BikeZone Password Reset';
$message = "Hi $fullName,\r\n\r\nClick here to reset your password: https://bikezone.example.com/reset-password?email=$email\r\n\r\nIf you did not request this, please ignore this email.\r\n\r\n-Team BikeZone";
$mailSent = send_email($email, $subject, $message, env('EMAIL_USER', 'no-reply@bikezone.com'), 'BikeZone');
if (!$mailSent) {
    http_response_code(500);
    $response['message'] = 'Unable to send password reset email. Please try again later.';
    echo json_encode($response);
    exit;
}

$response['success'] = true;
$response['message'] = 'Password reset email sent.';

echo json_encode($response);
