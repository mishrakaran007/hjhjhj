<?php
declare(strict_types=1);
require_once __DIR__ . '/../../includes/auth-check.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sb_json(['error' => 'Method not allowed.'], 405);
}

$input    = sb_read_json_input() ?: $_POST;
$email    = strtolower(trim((string)($input['email'] ?? '')));
$password = (string)($input['password'] ?? '');

if (!filter_var($email, FILTER_VALIDATE_EMAIL) || $password === '') {
    sb_json(['error' => 'Please enter a valid email address and password.'], 422);
}

try {
    $stmt = sb_db()->prepare('SELECT id, full_name, email, password_hash, role, status, selected_track_slug FROM users WHERE email = ? LIMIT 1');
    $stmt->execute([$email]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($password, (string)$user['password_hash'])) {
        sb_json(['error' => 'Invalid email or password.'], 401);
    }

    if ($user['status'] !== 'active') {
        sb_json(['error' => 'This account is suspended. Contact the administrator.'], 403);
    }

    session_regenerate_id(true);
    $_SESSION['user'] = [
        'id'                  => (int)$user['id'],
        'full_name'           => $user['full_name'],
        'email'               => $user['email'],
        'role'                => $user['role'],
        'selected_track_slug' => $user['selected_track_slug'],
    ];
    $_SESSION['last_activity'] = time();
    $_SESSION['sb_csrf'] = bin2hex(random_bytes(32));

    $upd = sb_db()->prepare('UPDATE users SET last_login_at = NOW() WHERE id = ?');
    $upd->execute([(int)$user['id']]);

    sb_audit('auth.login', 'users:' . $user['id'], 'Role=' . $user['role']);

    sb_json([
        'ok'         => true,
        'csrf_token' => $_SESSION['sb_csrf'],
        'user'       => $_SESSION['user'],
        'redirect'   => sb_role_api_redirect((string)$user['role']),
    ]);
} catch (Throwable) {
    sb_json(['error' => 'Authentication service unavailable. Verify MySQL is running.'], 503);
}
