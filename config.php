<?php
function load_env() {
    static $env;
    if ($env !== null) {
        return $env;
    }

    $env = [];
    $path = dirname(__DIR__) . '/.env';

    if (!is_file($path)) {
        return $env;
    }

    $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    foreach ($lines as $line) {
        $line = trim($line);
        if ($line === '' || $line[0] === '#') {
            continue;
        }

        $parts = explode('=', $line, 2);
        if (count($parts) !== 2) {
            continue;
        }

        $name = trim($parts[0]);
        $value = trim($parts[1]);

        if (($value[0] ?? '') === '"' && substr($value, -1) === '"') {
            $value = substr($value, 1, -1);
        } elseif (($value[0] ?? '') === '\'' && substr($value, -1) === '\'') {
            $value = substr($value, 1, -1);
        }

        $env[$name] = $value;
        if (getenv($name) === false) {
            putenv("$name=$value");
        }
    }

    return $env;
}

function env($key, $default = null) {
    $env = load_env();
    return array_key_exists($key, $env) ? $env[$key] : $default;
}

function require_env($key) {
    $value = env($key);
    if ($value === null) {
        throw new RuntimeException("Missing required environment variable: $key");
    }
    return $value;
}

function db_connect() {
    $host = env('DB_HOST', 'localhost');
    $user = env('DB_USER', 'root');
    $pass = env('DB_PASSWORD', '');
    $name = env('DB_NAME', 'bikezone');
    $port = env('DB_PORT', '3306');

    $conn = new mysqli($host, $user, $pass, $name, intval($port));
    if ($conn->connect_error) {
        return null;
    }
    return $conn;
}
