<?php
declare(strict_types=1);
require_once __DIR__ . '/../../includes/auth-check.php';

$user = sb_require_api_role(['student']);
$pdo  = sb_db();
$uid  = (int)$user['id'];

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $stmt = $pdo->prepare(
        'SELECT u.full_name, u.email, u.phone, u.selected_track_slug,
                sp.dob, sp.state_name, sp.education_level, sp.height_cm, sp.target_exam, sp.bio
         FROM users u
         LEFT JOIN student_profiles sp ON sp.user_id = u.id
         WHERE u.id = ? LIMIT 1'
    );
    $stmt->execute([$uid]);
    sb_json(['profile' => $stmt->fetch()]);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!sb_verify_csrf(sb_request_csrf())) {
        sb_json(['error' => 'Invalid security token. Please refresh the page.'], 403);
    }
    $in = sb_read_json_input() ?: $_POST;
    $fullName = trim((string)($in['full_name'] ?? $user['full_name']));
    $phone    = trim((string)($in['phone'] ?? ''));
    $track    = trim((string)($in['selected_track_slug'] ?? $user['selected_track_slug']));
    $dob      = trim((string)($in['dob'] ?? '')) ?: null;
    $state    = trim((string)($in['state_name'] ?? ''));
    $edu      = trim((string)($in['education_level'] ?? ''));
    $height   = is_numeric($in['height_cm'] ?? null) ? (float)$in['height_cm'] : null;
    $target   = trim((string)($in['target_exam'] ?? 'Agniveer General Duty (GD)'));
    $bio      = trim((string)($in['bio'] ?? ''));

    $allowedTracks = ['agniveer-gd', 'agniveer-tradesman', 'agniveer-technical', 'agniveer-clerk'];
    if (!in_array($track, $allowedTracks, true)) {
        $track = 'agniveer-gd';
    }

    $pdo->prepare('UPDATE users SET full_name = ?, phone = ?, selected_track_slug = ? WHERE id = ?')
        ->execute([$fullName, $phone ?: null, $track, $uid]);

    $pdo->prepare(
        'INSERT INTO student_profiles (user_id, dob, state_name, education_level, height_cm, target_exam, bio)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           dob = VALUES(dob), state_name = VALUES(state_name), education_level = VALUES(education_level),
           height_cm = VALUES(height_cm), target_exam = VALUES(target_exam), bio = VALUES(bio)'
    )->execute([$uid, $dob, $state, $edu, $height, $target, $bio]);

    $_SESSION['user']['full_name'] = $fullName;
    $_SESSION['user']['selected_track_slug'] = $track;
    sb_json(['ok' => true]);
}

sb_json(['error' => 'Method not allowed.'], 405);
