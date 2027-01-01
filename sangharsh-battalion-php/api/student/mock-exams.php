<?php
declare(strict_types=1);
require_once __DIR__ . '/../../includes/auth-check.php';

$user = sb_require_api_role(['student']);
$pdo  = sb_db();
$uid  = (int)$user['id'];

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (!empty($_GET['exam_id'])) {
        $examId = (int)$_GET['exam_id'];
        $eStmt = $pdo->prepare('SELECT id, title, duration_minutes, total_marks, difficulty FROM mock_exams WHERE id = ? AND is_active = 1 LIMIT 1');
        $eStmt->execute([$examId]);
        $exam = $eStmt->fetch();
        if (!$exam) {
            sb_json(['error' => 'Mock exam not found.'], 404);
        }
        $qStmt = $pdo->prepare('SELECT id, subject, question_text, option_a, option_b, option_c, option_d, marks FROM questions WHERE exam_id = ? ORDER BY id ASC');
        $qStmt->execute([$examId]);
        sb_json(['exam' => $exam, 'questions' => $qStmt->fetchAll()]);
    }

    $exams = $pdo->query('SELECT id, track_slug, title, duration_minutes, total_marks, difficulty FROM mock_exams WHERE is_active = 1 ORDER BY id DESC')->fetchAll();
    $history = $pdo->prepare('SELECT er.id, er.score, er.total_marks, er.correct_count, er.wrong_count, er.total_questions, er.submitted_at, me.title FROM exam_results er JOIN mock_exams me ON me.id = er.exam_id WHERE er.user_id = ? ORDER BY er.submitted_at DESC LIMIT 20');
    $history->execute([$uid]);
    sb_json(['exams' => $exams, 'history' => $history->fetchAll()]);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!sb_verify_csrf(sb_request_csrf())) {
        sb_json(['error' => 'Invalid security token.'], 403);
    }
    $in = sb_read_json_input();
    $examId = (int)($in['exam_id'] ?? 0);
    $answers = is_array($in['answers'] ?? null) ? $in['answers'] : [];

    $qStmt = $pdo->prepare('SELECT id, correct_option, marks FROM questions WHERE exam_id = ?');
    $qStmt->execute([$examId]);
    $questions = $qStmt->fetchAll();
    if (!$questions) {
        sb_json(['error' => 'No questions found for this mock exam.'], 404);
    }

    $score = 0.0;
    $totalMarks = 0.0;
    $correct = 0;
    $wrong = 0;

    foreach ($questions as $q) {
        $qid = (string)$q['id'];
        $marks = (float)$q['marks'];
        $totalMarks += $marks;
        $picked = strtoupper(trim((string)($answers[$qid] ?? '')));
        if ($picked === '') {
            continue;
        }
        if ($picked === strtoupper((string)$q['correct_option'])) {
            $score += $marks;
            $correct++;
        } else {
            $wrong++;
        }
    }

    $pdo->prepare(
        'INSERT INTO exam_results (user_id, exam_id, score, total_marks, correct_count, wrong_count, total_questions)
         VALUES (?, ?, ?, ?, ?, ?, ?)'
    )->execute([$uid, $examId, $score, $totalMarks, $correct, $wrong, count($questions)]);

    sb_json([
        'ok'              => true,
        'score'           => $score,
        'total_marks'     => $totalMarks,
        'correct_count'   => $correct,
        'wrong_count'     => $wrong,
        'total_questions' => count($questions),
    ]);
}

sb_json(['error' => 'Method not allowed.'], 405);
