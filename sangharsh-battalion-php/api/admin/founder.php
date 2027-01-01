<?php
declare(strict_types=1);
require_once __DIR__ . '/../../includes/auth-check.php';

sb_require_api_role(['admin']);
$pdo = sb_db();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $profile = $pdo->query('SELECT id, full_name, designation, email, mobile, country_code, photo_path, story_text, updated_at FROM founder_profile ORDER BY id ASC LIMIT 1')->fetch();
    $questions = $pdo->query('SELECT id, reference_number, student_name, email, mobile, category, question, response, status, created_at FROM founder_questions ORDER BY id DESC LIMIT 100')->fetchAll();
    sb_json(['profile' => $profile ?: null, 'questions' => $questions]);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!sb_verify_csrf(sb_request_csrf())) {
        sb_json(['error' => 'Invalid security token.'], 403);
    }

    // Photo DP upload (multipart/form-data)
    if (!empty($_FILES['photo']['tmp_name'])) {
        $check = sb_validate_upload(
            $_FILES['photo'],
            ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'],
            8 * 1024 * 1024
        );
        if (!$check['ok']) {
            sb_json(['error' => $check['error']], 422);
        }
        $dir = __DIR__ . '/../../uploads/profiles/';
        if (!is_dir($dir)) {
            mkdir($dir, 0750, true);
        }
        $fname = 'founder-' . bin2hex(random_bytes(8)) . '.' . $check['ext'];
        if (!move_uploaded_file($_FILES['photo']['tmp_name'], $dir . $fname)) {
            sb_json(['error' => 'Failed to save uploaded portrait image.'], 500);
        }
        $relPath = 'uploads/profiles/' . $fname;
        $pdo->prepare('UPDATE founder_profile SET photo_path = ? ORDER BY id ASC LIMIT 1')->execute([$relPath]);
        sb_audit('admin.founder_dp', 'founder_profile', $relPath);
        sb_json(['ok' => true, 'photo_path' => $relPath]);
    }

    $in = sb_read_json_input() ?: $_POST;
    $action = (string)($in['action'] ?? 'update_profile');

    if ($action === 'reply_question') {
        $qid = (int)($in['id'] ?? 0);
        $status = (string)($in['status'] ?? 'answered');
        $response = trim((string)($in['response'] ?? ''));
        if (!in_array($status, ['pending', 'in_progress', 'answered', 'closed'], true)) {
            $status = 'answered';
        }
        $pdo->prepare('UPDATE founder_questions SET status = ?, response = ? WHERE id = ?')->execute([$status, $response, $qid]);
        sb_audit('admin.founder_question', 'founder_questions:' . $qid, 'status=' . $status);
        sb_json(['ok' => true]);
    }

    $fullName = trim((string)($in['full_name'] ?? 'MISHRA KARAN VICKYBHAI'));
    $desig    = trim((string)($in['designation'] ?? 'Founder — SANGHARSH BATTALION'));
    $email    = trim((string)($in['email'] ?? 'mishrakaran2006@gmail.com'));
    $mobile   = trim((string)($in['mobile'] ?? '9974996684'));
    $story    = trim((string)($in['story_text'] ?? ''));

    $pdo->prepare('UPDATE founder_profile SET full_name = ?, designation = ?, email = ?, mobile = ?, story_text = ? ORDER BY id ASC LIMIT 1')
        ->execute([$fullName, $desig, $email, $mobile, $story]);
    sb_audit('admin.founder_profile', 'founder_profile', 'Profile updated');
    sb_json(['ok' => true]);
}

sb_json(['error' => 'Method not allowed.'], 405);
