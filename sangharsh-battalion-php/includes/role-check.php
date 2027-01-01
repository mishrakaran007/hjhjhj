<?php
declare(strict_types=1);

/**
 * Dedicated Role-Based Authorization Helpers (Student · Executive · Admin)
 * Always enforce server-side against live MySQL session/user state.
 */

const SB_VALID_ROLES = ['student', 'executive', 'admin'];

function sb_has_role(array $user, array $allowedRoles): bool {
    $role = (string)($user['role'] ?? '');
    return in_array($role, $allowedRoles, true);
}

function sb_render_forbidden_page(string $actualRole, string $requiredSummary = ''): never {
    http_response_code(403);
    $dashboard = sb_role_dashboard($actualRole);
    $detail = $requiredSummary !== ''
        ? 'Required role: <strong>' . sb_e($requiredSummary) . '</strong>. '
        : '';
    echo '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">'
        . '<title>Access Restricted (403) — Sangharsh Battalion</title>'
        . '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
        . '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Oswald:wght@500;600;700&family=Roboto+Mono:wght@400;500&display=swap" rel="stylesheet">'
        . '<link rel="stylesheet" href="../assets/css/style.css"></head>'
        . '<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:2rem;background:#f3f0e8;color:#171c19;">'
        . '<div class="sb-card" style="max-width:520px;width:100%;border-top:3px solid #b69a61;padding:2.25rem;">'
        . '<p class="sb-mono sb-card-code">HTTP 403 &middot; Role Authorization</p>'
        . '<h1 style="margin:0.45rem 0 0.75rem;font-family:\'Oswald\',sans-serif;font-size:2rem;">Access Restricted</h1>'
        . '<p style="margin:0 0 1.4rem;color:#54574d;font-size:0.95rem;">' . $detail
        . 'Your account role (<strong>' . sb_e($actualRole) . '</strong>) does not have permission to open this workspace.</p>'
        . '<div style="display:flex;flex-wrap:wrap;gap:0.75rem;">'
        . '<a class="sb-btn sb-btn-dark" href="' . sb_e($dashboard) . '">Open My Dashboard</a>'
        . '<a class="sb-btn sb-btn-outline-dark" href="../logout.php">Sign Out</a>'
        . '</div></div></body></html>';
    exit;
}

function sb_assert_page_role(array $user, array $allowedRoles): void {
    if (!sb_has_role($user, $allowedRoles)) {
        sb_render_forbidden_page((string)($user['role'] ?? 'student'), implode(' / ', $allowedRoles));
    }
}

function sb_assert_api_role(array $user, array $allowedRoles): void {
    if (!sb_has_role($user, $allowedRoles)) {
        sb_json(['error' => 'Forbidden: insufficient role permissions.'], 403);
    }
}

/**
 * Check whether an executive officer is strictly assigned to a specific student.
 */
function sb_executive_owns_student(int $executiveId, int $studentId): bool {
    if ($executiveId <= 0 || $studentId <= 0) {
        return false;
    }
    $stmt = sb_db()->prepare('SELECT 1 FROM executive_assignments WHERE executive_id = ? AND student_id = ? LIMIT 1');
    $stmt->execute([$executiveId, $studentId]);
    return (bool)$stmt->fetchColumn();
}
