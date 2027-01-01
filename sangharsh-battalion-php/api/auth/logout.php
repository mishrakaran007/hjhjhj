<?php
declare(strict_types=1);
require_once __DIR__ . '/../../includes/auth-check.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sb_json(['error' => 'Method not allowed.'], 405);
}

$user = sb_current_user();
if ($user) {
    sb_audit('auth.logout', 'users:' . $user['id'], 'User signed out');
}

$_SESSION = [];
if (ini_get('session.use_cookies')) {
    $params = session_get_cookie_params();
    setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], (bool)$params['secure'], (bool)$params['httponly']);
}
session_destroy();

sb_json(['ok' => true]);
