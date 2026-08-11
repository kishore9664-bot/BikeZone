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

if (!$email) {
    $response['message'] = 'Please provide an email address.';
    echo json_encode($response);
    exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $response['message'] = 'Please enter a valid email address.';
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

$stmt = $conn->prepare('SELECT email FROM users WHERE email = ? LIMIT 1');
$stmt->bind_param('s', $email);
$stmt->execute();
$stmt->store_result();
$alreadyRegistered = $stmt->num_rows > 0;
$stmt->close();

$subject = $alreadyRegistered
    ? 'BikeZone Newsletter — fresh off the blog'
    : 'Welcome to the BikeZone Newsletter 🏍️';
$message = "Hi there,\r\n\r\nThank you for subscribing to the BikeZone newsletter!\r\nYou will now receive the latest updates on new bikes, spare part deals, and seasonal discounts.\r\n\r\nStay safe on the road,\r\nTeam BikeZone";
$htmlMessage = render_newsletter_email($alreadyRegistered);
$mailSent = send_email($email, $subject, $message, env('EMAIL_USER', 'no-reply@bikezone.com'), 'BikeZone', $htmlMessage);

if (!$mailSent) {
    http_response_code(500);
    $response['message'] = 'The subscription email could not be sent at this time. Please try again later.';
    echo json_encode($response);
    $conn->close();
    exit;
}

$response['success'] = true;
$response['message'] = 'Thank you! A welcome email has been sent to your inbox.';
if ($alreadyRegistered) {
    $response['message'] = 'You are already registered. A welcome email has been resent to your inbox.';
}

echo json_encode($response);

$conn->close();
