<?php
declare(strict_types=1);
require_once __DIR__ . '/../../includes/auth-check.php';

$admin = sb_require_api_role(['admin']);
$pdo   = sb_db();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $letters = $pdo->query(
        'SELECT cl.id, cl.student_id, u.full_name AS student_name, u.email AS student_email, cl.title, cl.file_name, cl.file_path, cl.note, cl.uploaded_at
         FROM call_letters cl
         JOIN users u ON u.id = cl.student_id
         ORDER BY cl.uploaded_at DESC'
    )->fetchAll();

    $subs = $pdo->query(
        'SELECT s.id, s.user_id, u.full_name, u.email, s.plan_name, s.status, s.includes_assistance, s.starts_at, s.ends_at
         FROM subscriptions s
         JOIN users u ON u.id = s.user_id
         ORDER BY s.id DESC'
    )->fetchAll();

    sb_json(['call_letters' => $letters, 'subscriptions' => $subs]);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!sb_verify_csrf(sb_request_csrf())) {
        sb_json(['error' => 'Invalid security token.'], 403);
    }

    if (!empty($_FILES['call_letter']['tmp_name'])) {
        $studentId = (int)($_POST['student_id'] ?? 0);
        $title = trim((string)($_POST['title'] ?? 'Official Call Letter'));
        $note = trim((string)($_POST['note'] ?? ''));

        $check = sb_validate_upload(
            $_FILES['call_letter'],
            ['application/pdf' => 'pdf', 'image/jpeg' => 'jpg', 'image/png' => 'png'],
            8 * 1024 * 1024
        );
        if (!$check['ok']) {
            sb_json(['error' => $check['error']], 422);
        }
        $dir = __DIR__ . '/../../uploads/documents/';
        if (!is_dir($dir)) {
            mkdir($dir, 0750, true);
        }
        $fname = 'call-' . $studentId . '-' . bin2hex(random_bytes(8)) . '.' . $check['ext'];
        if (!move_uploaded_file($_FILES['call_letter']['tmp_name'], $dir . $fname)) {
            sb_json(['error' => 'Failed to store call letter file.'], 500);
        }
        $rel = 'uploads/documents/' . $fname;
        $pdo->prepare('INSERT INTO call_letters (student_id, title, file_name, file_path, note, uploaded_by) VALUES (?, ?, ?, ?, ?, ?)')
            ->execute([$studentId, $title, basename((string)$_FILES['call_letter']['name']), $rel, $note, (int)$admin['id']]);
        sb_audit('admin.call_letter_upload', 'student:' . $studentId, $title);
        sb_json(['ok' => true], 201);
    }

    $in = sb_read_json_input() ?: $_POST;
    $action = (string)($in['action'] ?? '');
    if ($action === 'grant_subscription') {
        $userId = (int)($in['user_id'] ?? 0);
        $plan   = trim((string)($in['plan_name'] ?? 'Premium Assistance Plan'));
        $days   = max(1, min(730, (int)($in['duration_days'] ?? 180)));
        $starts = date('Y-m-d');
        $ends   = date('Y-m-d', strtotime("+{$days} days"));
        $pdo->prepare('INSERT INTO subscriptions (user_id, plan_name, status, includes_assistance, starts_at, ends_at) VALUES (?, ?, "active", 1, ?, ?)')
            ->execute([$userId, $plan, $starts, $ends]);
        sb_audit('admin.sub_grant', 'users:' . $userId, $plan);
        sb_json(['ok' => true]);
    }
    if ($action === 'revoke_subscription') {
        $subId = (int)($in['subscription_id'] ?? 0);
        $pdo->prepare('UPDATE subscriptions SET status = "cancelled" WHERE id = ?')->execute([$subId]);
        sb_audit('admin.sub_revoke', 'subscriptions:' . $subId, 'Cancelled');
        sb_json(['ok' => true]);
    }

    sb_json(['error' => 'Invalid request.'], 400);
}

sb_json(['error' => 'Method not allowed.'], 405);
