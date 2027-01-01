<?php
declare(strict_types=1);
require_once __DIR__ . '/../../includes/auth-check.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    sb_json(['error' => 'Method not allowed.'], 405);
}

$user = sb_current_user();
if (!$user) {
    sb_json(['authenticated' => false, 'csrf_token' => sb_csrf_token()]);
}

sb_json([
    'authenticated' => true,
    'csrf_token'    => sb_csrf_token(),
    'user'          => $user,
    'redirect'      => sb_role_api_redirect((string)$user['role']),
]);
