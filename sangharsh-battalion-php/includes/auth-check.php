<?php
declare(strict_types=1);

require_once __DIR__ . '/functions.php';

/**
 * Enforce authenticated session & exact server-side role authorization on PHP pages.
 */
function sb_require_page_role(array $allowedRoles): array {
    $user = sb_current_user();
    if (!$user) {
        header('Location: ../login.html?next=auth');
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
            header('Location: ../login.html?reason=inactive');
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
        echo '<!DOCTYPE html><html><body style="font-family:sans-serif;padding:40px;background:#f3f0e8;color:#171c19;"><h2>Database connection unavailable</h2><p>Ensure MySQL is running and <code>database/sangharsh_battalion.sql</code> has been imported.</p><a href="../login.html">Return to Login</a></body></html>';
        exit;
    }

    if (!in_array((string)$user['role'], $allowedRoles, true)) {
        http_response_code(403);
        $target = sb_role_dashboard((string)$user['role']);
        echo '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Access Restricted</title><link rel="stylesheet" href="../assets/css/style.css"></head><body style="padding:4rem 1.5rem;background:#f3f0e8;"><div style="max-width:520px;margin:0 auto;border:1px solid #b69a61;background:#fff;padding:2rem;"><h1>Access Restricted (403)</h1><p>Your account role (<strong>' . sb_e($user['role']) . '</strong>) does not have permission to open this workspace.</p><a class="sb-btn sb-btn-dark" href="' . sb_e($target) . '">Go to My Dashboard</a></div></body></html>';
        exit;
    }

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

    if (!in_array((string)$user['role'], $allowedRoles, true)) {
        sb_json(['error' => 'Forbidden: insufficient role permissions.'], 403);
    }

    return $user;
}
