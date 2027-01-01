<?php
declare(strict_types=1);
require_once __DIR__ . '/../../includes/auth-check.php';

$user = sb_require_api_role(['student']);
$pdo  = sb_db();
$uid  = (int)$user['id'];

$examCount = $pdo->prepare('SELECT COUNT(*) FROM exam_results WHERE user_id = ?');
$examCount->execute([$uid]);

$progressCount = $pdo->prepare('SELECT COUNT(*) FROM student_progress WHERE user_id = ?');
$progressCount->execute([$uid]);

$ticketCount = $pdo->prepare('SELECT COUNT(*) FROM support_tickets WHERE user_id = ?');
$ticketCount->execute([$uid]);

$recentExams = $pdo->prepare(
    'SELECT er.score, er.total_marks, er.submitted_at, me.title
     FROM exam_results er
     JOIN mock_exams me ON me.id = er.exam_id
     WHERE er.user_id = ?
     ORDER BY er.submitted_at DESC LIMIT 8'
);
$recentExams->execute([$uid]);

$materials = $pdo->prepare('SELECT id, title, subject, chapter, resource_type, resource_url FROM study_materials WHERE is_published = 1 AND (track_slug = ? OR track_slug = "all") ORDER BY created_at DESC LIMIT 6');
$materials->execute([$user['selected_track_slug']]);

sb_json([
    'user'           => $user,
    'premium_active' => sb_has_premium_access($uid, 'student'),
    'counts'         => [
        'exams_taken'   => (int)$examCount->fetchColumn(),
        'progress_logs' => (int)$progressCount->fetchColumn(),
        'tickets'       => (int)$ticketCount->fetchColumn(),
    ],
    'recent_exams'   => array_reverse($recentExams->fetchAll()),
    'materials'      => $materials->fetchAll(),
]);
