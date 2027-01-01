<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/functions.php';

$user = sb_current_user();
if ($user) {
    sb_audit('auth.logout', 'users:' . $user['id'], 'User signed out via logout.php');
}

$_SESSION = [];
if (ini_get('session.use_cookies')) {
    $params = session_get_cookie_params();
    setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], (bool)$params['secure'], (bool)$params['httponly']);
}
session_destroy();

header('Location: login.php?reason=signed_out');
exit;
