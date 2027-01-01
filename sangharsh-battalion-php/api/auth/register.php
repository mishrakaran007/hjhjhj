<?php
declare(strict_types=1);
require_once __DIR__ . '/../../includes/auth-check.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sb_json(['error' => 'Method not allowed.'], 405);
}

$input    = sb_read_json_input() ?: $_POST;
$fullName = trim((string)($input['full_name'] ?? ''));
$email    = strtolower(trim((string)($input['email'] ?? '')));
$phone    = trim((string)($input['phone'] ?? ''));
$track    = trim((string)($input['selected_track_slug'] ?? 'agniveer-gd'));
$password = (string)($input['password'] ?? '');

$allowedTracks = ['agniveer-gd', 'agniveer-tradesman', 'agniveer-technical', 'agniveer-clerk'];
if (!in_array($track, $allowedTracks, true)) {
    $track = 'agniveer-gd';
}

if (mb_strlen($fullName) < 2) {
    sb_json(['error' => 'Please enter your full name.'], 422);
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    sb_json(['error' => 'Please enter a valid email address.'], 422);
}
if (strlen($password) < 8) {
    sb_json(['error' => 'Password must be at least 8 characters long.'], 422);
}

try {
    $pdo = sb_db();
    $check = $pdo->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
    $check->execute([$email]);
    if ($check->fetch()) {
        sb_json(['error' => 'An account with this email already exists. Please sign in.'], 409);
    }

    $hash = password_hash($password, PASSWORD_DEFAULT);

    // Public registration strictly enforces the 'student' role server-side
    $pdo->beginTransaction();
    $ins = $pdo->prepare(
        'INSERT INTO users (full_name, email, phone, password_hash, role, status, selected_track_slug) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    $ins->execute([$fullName, $email, $phone ?: null, $hash, 'student', 'active', $track]);
    $newId = (int)$pdo->lastInsertId();

    $prof = $pdo->prepare('INSERT INTO student_profiles (user_id, target_exam) VALUES (?, ?)');
    $prof->execute([$newId, ucwords(str_replace('-', ' ', $track))]);
    $pdo->commit();

    session_regenerate_id(true);
    $_SESSION['user'] = [
        'id'                  => $newId,
        'full_name'           => $fullName,
        'email'               => $email,
        'role'                => 'student',
        'selected_track_slug' => $track,
    ];
    $_SESSION['last_activity'] = time();
    $_SESSION['sb_csrf'] = bin2hex(random_bytes(32));

    sb_audit('auth.register', 'users:' . $newId, 'New student registered');

    sb_json([
        'ok'         => true,
        'csrf_token' => $_SESSION['sb_csrf'],
        'user'       => $_SESSION['user'],
        'redirect'   => sb_role_api_redirect('student'),
    ], 201);
} catch (Throwable) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    sb_json(['error' => 'Registration failed. Ensure MySQL is running and try again.'], 500);
}
