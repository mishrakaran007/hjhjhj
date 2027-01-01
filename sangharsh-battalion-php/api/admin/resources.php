<?php
declare(strict_types=1);
require_once __DIR__ . '/../../includes/auth-check.php';

$admin = sb_require_api_role(['admin']);
$pdo   = sb_db();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $type = (string)($_GET['type'] ?? 'materials');
    return match ($type) {
        'exams' => sb_json(['items' => $pdo->query('SELECT * FROM mock_exams ORDER BY id DESC')->fetchAll()]),
        'questions' => sb_json(['items' => $pdo->query('SELECT q.*, me.title AS exam_title FROM questions q LEFT JOIN mock_exams me ON me.id = q.exam_id ORDER BY q.id DESC LIMIT 200')->fetchAll()]),
        'notifications' => sb_json(['items' => $pdo->query('SELECT * FROM notifications ORDER BY id DESC')->fetchAll()]),
        'media' => sb_json(['items' => $pdo->query('SELECT * FROM media ORDER BY id DESC')->fetchAll()]),
        default => sb_json(['items' => $pdo->query('SELECT * FROM study_materials ORDER BY id DESC')->fetchAll()]),
    };
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!sb_verify_csrf(sb_request_csrf())) {
        sb_json(['error' => 'Invalid security token.'], 403);
    }

    // Handle media upload
    if (!empty($_FILES['media_file']['tmp_name'])) {
        $check = sb_validate_upload(
            $_FILES['media_file'],
            ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'application/pdf' => 'pdf'],
            8 * 1024 * 1024
        );
        if (!$check['ok']) {
            sb_json(['error' => $check['error']], 422);
        }
        $dir = __DIR__ . '/../../uploads/resources/';
        if (!is_dir($dir)) {
            mkdir($dir, 0750, true);
        }
        $fname = 'media-' . bin2hex(random_bytes(8)) . '.' . $check['ext'];
        if (!move_uploaded_file($_FILES['media_file']['tmp_name'], $dir . $fname)) {
            sb_json(['error' => 'Failed to save uploaded media file.'], 500);
        }
        $title = trim((string)($_POST['title'] ?? 'Uploaded Asset'));
        $cat = trim((string)($_POST['category'] ?? 'general'));
        $rel = 'uploads/resources/' . $fname;
        $pdo->prepare('INSERT INTO media (title, category, file_path, mime_type, uploaded_by) VALUES (?, ?, ?, ?, ?)')
            ->execute([$title, $cat, $rel, $check['mime'], (int)$admin['id']]);
        sb_audit('admin.media_upload', 'media', $title);
        sb_json(['ok' => true, 'file_path' => $rel], 201);
    }

    $in = sb_read_json_input() ?: $_POST;
    $type = (string)($in['type'] ?? 'material');
    $action = (string)($in['action'] ?? 'create');

    if ($action === 'delete') {
        $id = (int)($in['id'] ?? 0);
        $tableMap = [
            'material'     => 'study_materials',
            'exam'         => 'mock_exams',
            'question'     => 'questions',
            'notification' => 'notifications',
            'media'        => 'media',
        ];
        if (!isset($tableMap[$type])) {
            sb_json(['error' => 'Invalid resource type.'], 400);
        }
        $table = $tableMap[$type];
        $pdo->prepare("DELETE FROM {$table} WHERE id = ?")->execute([$id]);
        sb_audit('admin.delete_' . $type, $table . ':' . $id, 'Deleted');
        sb_json(['ok' => true]);
    }

    if ($type === 'material') {
        $pdo->prepare('INSERT INTO study_materials (track_slug, subject, chapter, title, resource_type, resource_url, description, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
            ->execute([
                trim((string)($in['track_slug'] ?? 'agniveer-gd')),
                trim((string)($in['subject'] ?? 'General Knowledge')),
                trim((string)($in['chapter'] ?? '')),
                trim((string)($in['title'] ?? 'Untitled Resource')),
                in_array(($in['resource_type'] ?? 'notes'), ['pdf', 'video', 'notes'], true) ? $in['resource_type'] : 'notes',
                trim((string)($in['resource_url'] ?? '')),
                trim((string)($in['description'] ?? '')),
                (int)$admin['id'],
            ]);
        sb_audit('admin.create_material', 'study_materials', (string)($in['title'] ?? ''));
        sb_json(['ok' => true], 201);
    }

    if ($type === 'exam') {
        $pdo->prepare('INSERT INTO mock_exams (track_slug, title, duration_minutes, total_marks, difficulty) VALUES (?, ?, ?, ?, ?)')
            ->execute([
                trim((string)($in['track_slug'] ?? 'agniveer-gd')),
                trim((string)($in['title'] ?? 'New Mock Exam')),
                max(5, (int)($in['duration_minutes'] ?? 30)),
                max(2, (int)($in['total_marks'] ?? 20)),
                in_array(($in['difficulty'] ?? 'Standard'), ['Foundation', 'Standard', 'Advanced'], true) ? $in['difficulty'] : 'Standard',
            ]);
        sb_audit('admin.create_exam', 'mock_exams', (string)($in['title'] ?? ''));
        sb_json(['ok' => true], 201);
    }

    if ($type === 'question') {
        $pdo->prepare('INSERT INTO questions (exam_id, track_slug, subject, question_text, option_a, option_b, option_c, option_d, correct_option, marks) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
            ->execute([
                !empty($in['exam_id']) ? (int)$in['exam_id'] : null,
                trim((string)($in['track_slug'] ?? 'agniveer-gd')),
                trim((string)($in['subject'] ?? 'General Knowledge')),
                trim((string)($in['question_text'] ?? '')),
                trim((string)($in['option_a'] ?? '')),
                trim((string)($in['option_b'] ?? '')),
                trim((string)($in['option_c'] ?? '')),
                trim((string)($in['option_d'] ?? '')),
                in_array(strtoupper((string)($in['correct_option'] ?? 'A')), ['A', 'B', 'C', 'D'], true) ? strtoupper((string)$in['correct_option']) : 'A',
                max(0.5, (float)($in['marks'] ?? 2)),
            ]);
        sb_audit('admin.create_question', 'questions', 'Added MCQ');
        sb_json(['ok' => true], 201);
    }

    if ($type === 'notification') {
        $pdo->prepare('INSERT INTO notifications (title, category, track_slug, body, priority) VALUES (?, ?, ?, ?, ?)')
            ->execute([
                trim((string)($in['title'] ?? 'Advisory')),
                trim((string)($in['category'] ?? 'General')),
                trim((string)($in['track_slug'] ?? 'all')),
                trim((string)($in['body'] ?? '')),
                ($in['priority'] ?? 'normal') === 'important' ? 'important' : 'normal',
            ]);
        sb_audit('admin.create_notification', 'notifications', (string)($in['title'] ?? ''));
        sb_json(['ok' => true], 201);
    }

    sb_json(['error' => 'Unsupported resource type.'], 400);
}

sb_json(['error' => 'Method not allowed.'], 405);
