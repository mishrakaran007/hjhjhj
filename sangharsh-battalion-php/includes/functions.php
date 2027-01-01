<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';

define('SB_APP_NAME', 'Sangharsh Battalion');
define('SB_FOUNDER_NAME', 'MISHRA KARAN VICKYBHAI');
define('SB_FOUNDER_EMAIL', 'mishrakaran2006@gmail.com');
define('SB_FOUNDER_PHONE', '+91 99749 96684');
define('SB_FOUNDER_WHATSAPP', '919974996684');
define('SB_HOURS', 'Mon - Sat');
define('SB_SESSION_TIMEOUT', 3600); // 60 minutes inactivity expiration

if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => '/',
        'httponly' => true,
        'samesite' => 'Lax',
        'secure'   => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
    ]);
    session_start();
}

// Enforce inactivity session expiration
if (!empty($_SESSION['last_activity']) && (time() - (int)$_SESSION['last_activity']) > SB_SESSION_TIMEOUT) {
    $_SESSION = [];
    session_regenerate_id(true);
}
$_SESSION['last_activity'] = time();

if (PHP_SAPI !== 'cli' && !headers_sent()) {
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: SAMEORIGIN');
    header('Referrer-Policy: strict-origin-when-cross-origin');
}

function sb_e(mixed $value): string {
    return htmlspecialchars((string)$value, ENT_QUOTES, 'UTF-8');
}

function sb_csrf_token(): string {
    if (empty($_SESSION['sb_csrf'])) {
        $_SESSION['sb_csrf'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['sb_csrf'];
}

function sb_verify_csrf(?string $token): bool {
    if (empty($_SESSION['sb_csrf']) || empty($token)) {
        return false;
    }
    return hash_equals($_SESSION['sb_csrf'], $token);
}

function sb_json(array $payload, int $status = 200): never {
    http_response_code($status);
    header('Content-Type: application/json; charset=UTF-8');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

function sb_read_json_input(): array {
    $raw = file_get_contents('php://input');
    if (!$raw) {
        return [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function sb_request_csrf(): ?string {
    if (!empty($_SERVER['HTTP_X_CSRF_TOKEN'])) {
        return (string)$_SERVER['HTTP_X_CSRF_TOKEN'];
    }
    if (!empty($_POST['csrf_token'])) {
        return (string)$_POST['csrf_token'];
    }
    $body = sb_read_json_input();
    return isset($body['csrf_token']) ? (string)$body['csrf_token'] : null;
}

function sb_current_user(): ?array {
    return (!empty($_SESSION['user']) && is_array($_SESSION['user'])) ? $_SESSION['user'] : null;
}

function sb_role_dashboard(string $role): string {
    return match ($role) {
        'admin'     => '../admin/dashboard.php',
        'executive' => '../executive/dashboard.php',
        default     => '../student/dashboard.php',
    };
}

function sb_role_api_redirect(string $role): string {
    return match ($role) {
        'admin'     => 'admin/dashboard.php',
        'executive' => 'executive/dashboard.php',
        default     => 'student/dashboard.php',
    };
}

function sb_has_premium_access(int $userId, string $role): bool {
    if ($role === 'admin') {
        return true;
    }
    try {
        $stmt = sb_db()->prepare(
            "SELECT COUNT(*) FROM subscriptions
             WHERE user_id = ? AND status = 'active' AND includes_assistance = 1
               AND (ends_at IS NULL OR ends_at >= CURDATE())"
        );
        $stmt->execute([$userId]);
        return ((int)$stmt->fetchColumn()) > 0;
    } catch (Throwable) {
        return false;
    }
}

function sb_audit(string $action, string $target, string $detail = ''): void {
    $user = sb_current_user();
    try {
        $stmt = sb_db()->prepare(
            'INSERT INTO audit_logs (actor_user_id, actor_email, action, target, detail) VALUES (?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $user['id'] ?? null,
            $user['email'] ?? 'anonymous',
            $action,
            $target,
            mb_substr($detail, 0, 255),
        ]);
    } catch (Throwable) {
        // Never break user flow if audit write fails
    }
}

function sb_validate_upload(array $file, array $allowedMimes, int $maxBytes): array {
    if (empty($file['tmp_name']) || ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        return ['ok' => false, 'error' => 'Please select a valid file to upload.'];
    }
    if (($file['size'] ?? 0) > $maxBytes) {
        return ['ok' => false, 'error' => 'File exceeds maximum allowed size (' . round($maxBytes / 1048576, 1) . ' MB).'];
    }
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = (string)$finfo->file($file['tmp_name']);
    if (!isset($allowedMimes[$mime])) {
        return ['ok' => false, 'error' => 'Unsupported file format detected.'];
    }
    return ['ok' => true, 'mime' => $mime, 'ext' => $allowedMimes[$mime]];
}
