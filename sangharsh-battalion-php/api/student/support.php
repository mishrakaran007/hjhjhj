<?php
declare(strict_types=1);
require_once __DIR__ . '/../../includes/auth-check.php';

$user = sb_require_api_role(['student']);
$pdo  = sb_db();
$uid  = (int)$user['id'];

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $stmt = $pdo->prepare('SELECT id, subject, category, message, reply, status, created_at, updated_at FROM support_tickets WHERE user_id = ? ORDER BY created_at DESC');
    $stmt->execute([$uid]);
    sb_json(['tickets' => $stmt->fetchAll()]);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!sb_verify_csrf(sb_request_csrf())) {
        sb_json(['error' => 'Invalid security token.'], 403);
    }
    $in = sb_read_json_input() ?: $_POST;
    $subject  = trim((string)($in['subject'] ?? ''));
    $category = trim((string)($in['category'] ?? 'General'));
    $message  = trim((string)($in['message'] ?? ''));

    if (mb_strlen($subject) < 3 || mb_strlen($message) < 10) {
        sb_json(['error' => 'Please enter a subject and detailed message (min 10 characters).'], 422);
    }

    // Automatically route ticket to the student's assigned executive if one exists
    $assign = $pdo->prepare('SELECT executive_id FROM executive_assignments WHERE student_id = ? LIMIT 1');
    $assign->execute([$uid]);
    $execId = $assign->fetchColumn() ?: null;

    $pdo->prepare('INSERT INTO support_tickets (user_id, assigned_executive_id, subject, category, message) VALUES (?, ?, ?, ?, ?)')
        ->execute([$uid, $execId, $subject, $category, $message]);

    sb_json(['ok' => true, 'id' => (int)$pdo->lastInsertId()], 201);
}

sb_json(['error' => 'Method not allowed.'], 405);
