<?php
declare(strict_types=1);

require_once __DIR__ . '/functions.php';
require_once __DIR__ . '/role-check.php';

/**
 * Enforce authenticated session & exact server-side role authorization on PHP pages.
 */
function sb_require_page_role(array $allowedRoles): array {
    $user = sb_current_user();
    if (!$user) {
        header('Location: ../login.php?next=auth');
        exit;
    }

    // Re-verify live role & account status against MySQL so revoked roles take effect immediately
    try {
        $stmt = sb_db()->prepare('SELECT id, full_name, email, role, status, selected_track_slug FROM users WHERE id = ? LIMIT 1');
        $stmt->execute([(int)$user['id']]);
        $fresh = $stmt->fetch();
        if (!$fresh || $fresh['status'] !== 'active') {
            $_SESSION = [];
            session_destroy();
            header('Location: ../login.php?reason=inactive');
            exit;
        }
        $_SESSION['user'] = [
            'id'                  => (int)$fresh['id'],
            'full_name'           => $fresh['full_name'],
            'email'               => $fresh['email'],
            'role'                => $fresh['role'],
            'selected_track_slug' => $fresh['selected_track_slug'],
        ];
        $user = $_SESSION['user'];
    } catch (Throwable) {
        http_response_code(503);
        echo '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Database Unavailable</title><link rel="stylesheet" href="../assets/css/style.css"></head><body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:2rem;background:#f3f0e8;color:#171c19;"><div class="sb-card" style="max-width:520px;border-top:3px solid #b69a61;"><p class="sb-mono sb-card-code">HTTP 503 &middot; MySQL Connection</p><h2 style="margin:0.4rem 0;font-family:\'Oswald\',sans-serif;">Database connection unavailable</h2><p>Ensure MySQL is running and <code>database/sangharsh_battalion.sql</code> has been imported via phpMyAdmin.</p><a class="sb-btn sb-btn-dark" href="../login.php">Return to Sign In</a></div></body></html>';
        exit;
    }

    sb_assert_page_role($user, $allowedRoles);
    return $user;
}

/**
 * Enforce authenticated session & exact server-side role authorization on JSON APIs.
 */
function sb_require_api_role(array $allowedRoles): array {
    $user = sb_current_user();
    if (!$user) {
        sb_json(['error' => 'Authentication required. Please sign in.'], 401);
    }

    try {
        $stmt = sb_db()->prepare('SELECT id, full_name, email, role, status, selected_track_slug FROM users WHERE id = ? LIMIT 1');
        $stmt->execute([(int)$user['id']]);
        $fresh = $stmt->fetch();
        if (!$fresh || $fresh['status'] !== 'active') {
            $_SESSION = [];
            sb_json(['error' => 'Account session is inactive. Please sign in again.'], 401);
        }
        $_SESSION['user'] = [
            'id'                  => (int)$fresh['id'],
            'full_name'           => $fresh['full_name'],
            'email'               => $fresh['email'],
            'role'                => $fresh['role'],
            'selected_track_slug' => $fresh['selected_track_slug'],
        ];
        $user = $_SESSION['user'];
    } catch (Throwable) {
        sb_json(['error' => 'Database connection error.'], 503);
    }

    sb_assert_api_role($user, $allowedRoles);
    return $user;
}
