<?php
declare(strict_types=1);
require_once __DIR__ . '/../../includes/auth-check.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sb_json(['error' => 'Method not allowed.'], 405);
}

$input = sb_read_json_input();
if (!$input) {
    $input = $_POST;
}

$name     = trim((string)($input['student_name'] ?? ''));
$email    = strtolower(trim((string)($input['email'] ?? '')));
$mobile   = trim((string)($input['mobile'] ?? ''));
$category = trim((string)($input['category'] ?? 'General Guidance'));
$question = trim((string)($input['question'] ?? ''));

if (mb_strlen($name) < 2 || !filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($question) < 10) {
    sb_json(['error' => 'Please enter a valid name, email, and a question of at least 10 characters.'], 422);
}

$ref = 'SB-' . strtoupper(bin2hex(random_bytes(4)));

try {
    $stmt = sb_db()->prepare(
        'INSERT INTO founder_questions (reference_number, student_name, email, mobile, category, question) VALUES (?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([$ref, $name, $email, $mobile ?: null, $category, $question]);
    sb_json(['ok' => true, 'reference_number' => $ref], 201);
} catch (Throwable) {
    sb_json(['error' => 'Failed to save your question. Please try again.'], 500);
}
