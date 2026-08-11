<?php
require_once __DIR__ . '/config.php';

function build_email_headers($fromEmail, $fromName, $isHtml = false) {
    $headers = [];
    $headers[] = 'From: ' . $fromName . ' <' . $fromEmail . '>';
    $headers[] = 'Reply-To: ' . $fromEmail;
    $headers[] = 'MIME-Version: 1.0';
    $headers[] = 'Content-Type: ' . ($isHtml ? 'text/html' : 'text/plain') . '; charset=UTF-8';
    $headers[] = 'X-Mailer: PHP/' . phpversion();
    return implode("\r\n", $headers);
}

/**
 * Send an email.
 *
 * @param string $to         Recipient address
 * @param string $subject    Subject line
 * @param string $body       Plain-text body (used as-is for text mail, or as the
 *                            fallback/alt text when $htmlBody is supplied)
 * @param string|null $fromEmail
 * @param string $fromName
 * @param string|null $htmlBody  Optional HTML body. When provided the email is sent
 *                                as HTML (with $body kept as the plain-text alternative
 *                                for clients/logs that need it).
 */
function send_email($to, $subject, $body, $fromEmail = null, $fromName = 'BikeZone', $htmlBody = null) {
    $service = strtolower(env('EMAIL_SERVICE', 'mail'));
    $fromEmail = $fromEmail ?: env('EMAIL_USER', 'no-reply@bikezone.com');
    $fromName = $fromName ?: 'BikeZone';
    $isHtml = $htmlBody !== null;
    $payload = $isHtml ? $htmlBody : $body;

    if ($service === 'gmail') {
        return send_gmail_smtp($to, $subject, $payload, $fromEmail, $fromName, $isHtml);
    }

    $headers = build_email_headers($fromEmail, $fromName, $isHtml);
    return @mail($to, $subject, $payload, $headers);
}

function send_gmail_smtp($to, $subject, $body, $fromEmail, $fromName, $isHtml = false) {
    $smtpHost = 'smtp.gmail.com';
    $smtpPort = intval(env('EMAIL_SMTP_PORT', 587));
    $username = require_env('EMAIL_USER');
    $password = require_env('EMAIL_PASS');

    $socket = stream_socket_client("tcp://{$smtpHost}:{$smtpPort}", $errno, $errstr, 30, STREAM_CLIENT_CONNECT);
    if (!$socket) {
        return false;
    }

    stream_set_timeout($socket, 30);

    if (!smtp_read_response($socket, 220)) {
        fclose($socket);
        return false;
    }

    if (!smtp_send_command($socket, "EHLO localhost\r\n", 250)) {
        fclose($socket);
        return false;
    }

    if (!smtp_send_command($socket, "STARTTLS\r\n", 220)) {
        fclose($socket);
        return false;
    }

    if (!stream_socket_enable_crypto($socket, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) {
        fclose($socket);
        return false;
    }

    if (!smtp_send_command($socket, "EHLO localhost\r\n", 250)) {
        fclose($socket);
        return false;
    }

    if (!smtp_send_command($socket, "AUTH LOGIN\r\n", 334)) {
        fclose($socket);
        return false;
    }

    if (!smtp_send_command($socket, base64_encode($username) . "\r\n", 334)) {
        fclose($socket);
        return false;
    }

    if (!smtp_send_command($socket, base64_encode($password) . "\r\n", 235)) {
        fclose($socket);
        return false;
    }

    if (!smtp_send_command($socket, "MAIL FROM:<{$fromEmail}>\r\n", 250)) {
        fclose($socket);
        return false;
    }

    if (!smtp_send_command($socket, "RCPT TO:<{$to}>\r\n", 250)) {
        fclose($socket);
        return false;
    }

    if (!smtp_send_command($socket, "DATA\r\n", 354)) {
        fclose($socket);
        return false;
    }

    $safeBody = str_replace("\n.", "\n..", $body);
    $contentType = $isHtml ? 'text/html' : 'text/plain';
    $encodedSubject = '=?UTF-8?B?' . base64_encode($subject) . '?=';
    $message = "Subject: {$encodedSubject}\r\n" .
               "From: {$fromName} <{$fromEmail}>\r\n" .
               "To: {$to}\r\n" .
               "MIME-Version: 1.0\r\n" .
               "Content-Type: {$contentType}; charset=UTF-8\r\n" .
               "Content-Transfer-Encoding: 8bit\r\n" .
               "\r\n" .
               $safeBody .
               "\r\n.\r\n";

    if (!smtp_send_command($socket, $message, 250)) {
        fclose($socket);
        return false;
    }

    smtp_send_command($socket, "QUIT\r\n", 221);
    fclose($socket);
    return true;
}

function smtp_read_response($socket, $expectedCode) {
    $response = '';
    while (($line = fgets($socket, 515)) !== false) {
        $response .= $line;
        if (isset($line[3]) && $line[3] === ' ') {
            break;
        }
    }
    return substr($response, 0, 3) == $expectedCode;
}

function smtp_send_command($socket, $command, $expectedCode) {
    fwrite($socket, $command);
    return smtp_read_response($socket, $expectedCode);
}
