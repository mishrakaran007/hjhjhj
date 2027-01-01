<?php
declare(strict_types=1);
require_once __DIR__ . '/../../includes/auth-check.php';

$user = sb_require_api_role(['student']);
$pdo  = sb_db();
$uid  = (int)$user['id'];

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $stmt = $pdo->prepare('SELECT id, entry_type, title, subject_or_metric, value_numeric, unit, is_completed, recorded_date FROM student_progress WHERE user_id = ? ORDER BY recorded_date DESC, id DESC LIMIT 100');
    $stmt->execute([$uid]);
    $exams = $pdo->prepare('SELECT er.score, er.total_marks, er.submitted_at, me.title FROM exam_results er JOIN mock_exams me ON me.id = er.exam_id WHERE er.user_id = ? ORDER BY er.submitted_at ASC LIMIT 20');
    $exams->execute([$uid]);
    sb_json(['logs' => $stmt->fetchAll(), 'exam_history' => $exams->fetchAll()]);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!sb_verify_csrf(sb_request_csrf())) {
        sb_json(['error' => 'Invalid security token.'], 403);
    }
    $in = sb_read_json_input() ?: $_POST;
    $action = (string)($in['action'] ?? 'create');

    if ($action === 'toggle') {
        $id = (int)($in['id'] ?? 0);
        $pdo->prepare('UPDATE student_progress SET is_completed = IF(is_completed = 1, 0, 1) WHERE id = ? AND user_id = ?')
            ->execute([$id, $uid]);
        sb_json(['ok' => true]);
    }

    if ($action === 'delete') {
        $id = (int)($in['id'] ?? 0);
        $pdo->prepare('DELETE FROM student_progress WHERE id = ? AND user_id = ?')->execute([$id, $uid]);
        sb_json(['ok' => true]);
    }

    $type   = (string)($in['entry_type'] ?? 'study');
    if (!in_array($type, ['study', 'fitness', 'planner'], true)) {
        $type = 'study';
    }
    $title  = trim((string)($in['title'] ?? ''));
    $metric = trim((string)($in['subject_or_metric'] ?? ''));
    $val    = is_numeric($in['value_numeric'] ?? null) ? (float)$in['value_numeric'] : null;
    $unit   = trim((string)($in['unit'] ?? ''));
    $date   = trim((string)($in['recorded_date'] ?? date('Y-m-d')));

    if ($title === '') {
        sb_json(['error' => 'Please enter a title for the log entry.'], 422);
    }

    $pdo->prepare(
        'INSERT INTO student_progress (user_id, entry_type, title, subject_or_metric, value_numeric, unit, recorded_date)
         VALUES (?, ?, ?, ?, ?, ?, ?)'
    )->execute([$uid, $type, $title, $metric, $val, $unit, $date]);

    sb_json(['ok' => true, 'id' => (int)$pdo->lastInsertId()], 201);
}

sb_json(['error' => 'Method not allowed.'], 405);
