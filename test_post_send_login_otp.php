<?php
$url = 'http://127.0.0.1:5000/php/send_login_otp.php';
$data = ['email' => 'test@example.com', 'password' => 'Test@1234'];
$options = [
    'http' => [
        'header'  => "Content-Type: application/json\r\n",
        'method'  => 'POST',
        'content' => json_encode($data),
        'ignore_errors' => true,
        'timeout' => 10,
    ],
];
$context  = stream_context_create($options);
$result = @file_get_contents($url, false, $context);
if ($result === false) {
    echo "REQUEST FAILED\n";
    if (isset($http_response_header)) {
        echo implode("\n", $http_response_header) . "\n";
    }
    exit(1);
}
// print response headers then body
if (isset($http_response_header)) {
    echo implode("\n", $http_response_header) . "\n\n";
}
echo $result . "\n";
