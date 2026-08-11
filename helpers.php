<?php
require_once __DIR__ . '/config.php';

function get_json_input() {
    $body = file_get_contents('php://input');
    $data = json_decode($body, true);
    return is_array($data) ? $data : [];
}

function json_response(array $data, int $status = 200) {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function error_response(string $message, int $status = 400) {
    json_response(['success' => false, 'message' => $message], $status);
}

function require_fields(array $payload, array $fields) {
    foreach ($fields as $field) {
        if (!array_key_exists($field, $payload) || $payload[$field] === '' || $payload[$field] === null) {
            error_response("Missing required field: $field", 422);
        }
    }
    return $payload;
}

function parse_duration_string(string $duration) {
    if (is_numeric($duration)) {
        return intval($duration);
    }

    if (preg_match('/^(\d+)([smhd])$/i', trim($duration), $matches)) {
        $value = intval($matches[1]);
        $unit = strtolower($matches[2]);
        return match ($unit) {
            's' => $value,
            'm' => $value * 60,
            'h' => $value * 3600,
            'd' => $value * 86400,
            default => $value,
        };
    }

    return 0;
}

function get_jwt_secret() {
    return env('JWT_SECRET', 'bikezone_default_secret');
}

function get_jwt_expiry_seconds() {
    $raw = env('JWT_EXPIRES_IN', '7d');
    $seconds = parse_duration_string($raw);
    return $seconds > 0 ? $seconds : 604800;
}
