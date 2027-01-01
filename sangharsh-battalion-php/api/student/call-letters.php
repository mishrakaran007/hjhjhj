<?php
declare(strict_types=1);
require_once __DIR__ . '/../../includes/auth-check.php';

$user = sb_require_api_role(['student']);
$pdo  = sb_db();
$uid  = (int)$user['id'];
$hasPremium = sb_has_premium_access($uid, 'student');

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $apps = $pdo->prepare('SELECT id, category_name, trade_preference, cycle_label, status, executive_notes, created_at FROM recruitment_applications WHERE student_id = ? ORDER BY created_at DESC');
    $apps->execute([$uid]);

    $letters = [];
    if ($hasPremium) {
        $lStmt = $pdo->prepare('SELECT id, title, file_name, file_path, note, uploaded_at FROM call_letters WHERE student_id = ? ORDER BY uploaded_at DESC');
        $lStmt->execute([$uid]);
        $letters = $lStmt->fetchAll();
    }

    sb_json([
        'premium_active' => $hasPremium,
        'applications'   => $apps->fetchAll(),
        'call_letters'   => $letters,
    ]);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!sb_verify_csrf(sb_request_csrf())) {
        sb_json(['error' => 'Invalid security token.'], 403);
    }
    if (!$hasPremium) {
        sb_json(['error' => 'An active Premium Assistance subscription is required for form-filling & call letter assistance.'], 403);
    }

    $category = trim((string)($_POST['category_name'] ?? 'Agniveer GD'));
    $trade    = trim((string)($_POST['trade_preference'] ?? ''));
    $cycle    = trim((string)($_POST['cycle_label'] ?? '2026-2027'));

    $docPath = '';
    if (!empty($_FILES['document']['tmp_name'])) {
        $check = sb_validate_upload(
            $_FILES['document'],
            ['application/pdf' => 'pdf', 'image/jpeg' => 'jpg', 'image/png' => 'png'],
            5 * 1024 * 1024
        );
        if (!$check['ok']) {
            sb_json(['error' => $check['error']], 422);
        }
        $targetDir = __DIR__ . '/../../uploads/documents/';
        if (!is_dir($targetDir)) {
            mkdir($targetDir, 0750, true);
        }
        $filename = 'app-' . $uid . '-' . bin2hex(random_bytes(8)) . '.' . $check['ext'];
        if (move_uploaded_file($_FILES['document']['tmp_name'], $targetDir . $filename)) {
            $docPath = 'uploads/documents/' . $filename;
        }
    }

    $assign = $pdo->prepare('SELECT executive_id FROM executive_assignments WHERE student_id = ? LIMIT 1');
    $assign->execute([$uid]);
    $execId = $assign->fetchColumn() ?: null;

    $pdo->prepare(
        'INSERT INTO recruitment_applications (student_id, assigned_executive_id, category_name, trade_preference, cycle_label, document_path)
         VALUES (?, ?, ?, ?, ?, ?)'
    )->execute([$uid, $execId, $category, $trade, $cycle, $docPath]);

    sb_audit('student.application_submit', 'student:' . $uid, $category);
    sb_json(['ok' => true], 201);
}

sb_json(['error' => 'Method not allowed.'], 405);
