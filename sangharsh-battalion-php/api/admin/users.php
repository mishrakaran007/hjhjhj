<?php
declare(strict_types=1);
require_once __DIR__ . '/../../includes/auth-check.php';

$admin = sb_require_api_role(['admin']);
$pdo   = sb_db();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $users = $pdo->query(
        'SELECT u.id, u.full_name, u.email, u.phone, u.role, u.status, u.selected_track_slug, u.created_at,
                ea.executive_id, ex.full_name AS executive_name,
                (SELECT COUNT(*) FROM subscriptions s WHERE s.user_id = u.id AND s.status = "active" AND s.includes_assistance = 1 AND (s.ends_at IS NULL OR s.ends_at >= CURDATE())) AS has_premium
         FROM users u
         LEFT JOIN executive_assignments ea ON ea.student_id = u.id
         LEFT JOIN users ex ON ex.id = ea.executive_id
         ORDER BY u.id DESC'
    )->fetchAll();
    sb_json(['users' => $users]);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!sb_verify_csrf(sb_request_csrf())) {
        sb_json(['error' => 'Invalid security token.'], 403);
    }
    $in = sb_read_json_input() ?: $_POST;
    $action = (string)($in['action'] ?? '');

    if ($action === 'update_role') {
        $targetId = (int)($in['user_id'] ?? 0);
        $role = (string)($in['role'] ?? 'student');
        if (!in_array($role, ['student', 'executive', 'admin'], true)) {
            sb_json(['error' => 'Invalid role specified.'], 422);
        }
        if ($targetId === (int)$admin['id'] && $role !== 'admin') {
            sb_json(['error' => 'You cannot demote your own active admin account.'], 400);
        }
        $pdo->prepare('UPDATE users SET role = ? WHERE id = ?')->execute([$role, $targetId]);
        if ($role === 'executive') {
            $pdo->prepare('INSERT IGNORE INTO executive_profiles (user_id) VALUES (?)')->execute([$targetId]);
        }
        sb_audit('admin.role_change', 'users:' . $targetId, 'new_role=' . $role);
        sb_json(['ok' => true]);
    }

    if ($action === 'update_status') {
        $targetId = (int)($in['user_id'] ?? 0);
        $status = (string)($in['status'] ?? 'active');
        if (!in_array($status, ['active', 'suspended'], true)) {
            sb_json(['error' => 'Invalid status.'], 422);
        }
        if ($targetId === (int)$admin['id'] && $status === 'suspended') {
            sb_json(['error' => 'You cannot suspend your own account.'], 400);
        }
        $pdo->prepare('UPDATE users SET status = ? WHERE id = ?')->execute([$status, $targetId]);
        sb_audit('admin.status_change', 'users:' . $targetId, 'status=' . $status);
        sb_json(['ok' => true]);
    }

    if ($action === 'assign_executive') {
        $studentId = (int)($in['student_id'] ?? 0);
        $execId = (int)($in['executive_id'] ?? 0);
        $notes = trim((string)($in['notes'] ?? ''));

        if ($execId <= 0) {
            $pdo->prepare('DELETE FROM executive_assignments WHERE student_id = ?')->execute([$studentId]);
            $pdo->prepare('UPDATE recruitment_applications SET assigned_executive_id = NULL WHERE student_id = ?')->execute([$studentId]);
            $pdo->prepare('UPDATE support_tickets SET assigned_executive_id = NULL WHERE user_id = ?')->execute([$studentId]);
            sb_audit('admin.unassign_exec', 'student:' . $studentId, 'Removed executive');
            sb_json(['ok' => true]);
        }

        $pdo->prepare(
            'INSERT INTO executive_assignments (executive_id, student_id, notes)
             VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE executive_id = VALUES(executive_id), notes = VALUES(notes), assigned_at = NOW()'
        )->execute([$execId, $studentId, $notes]);
        $pdo->prepare('UPDATE recruitment_applications SET assigned_executive_id = ? WHERE student_id = ?')->execute([$execId, $studentId]);
        $pdo->prepare('UPDATE support_tickets SET assigned_executive_id = ? WHERE user_id = ?')->execute([$execId, $studentId]);
        sb_audit('admin.assign_exec', 'student:' . $studentId, 'executive_id=' . $execId);
        sb_json(['ok' => true]);
    }

    sb_json(['error' => 'Unknown action.'], 400);
}

sb_json(['error' => 'Method not allowed.'], 405);
