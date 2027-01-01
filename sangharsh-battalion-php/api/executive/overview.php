<?php
declare(strict_types=1);
require_once __DIR__ . '/../../includes/auth-check.php';

$user = sb_require_api_role(['executive']);
$pdo  = sb_db();
$eid  = (int)$user['id'];

$assignedCount = $pdo->prepare('SELECT COUNT(*) FROM executive_assignments WHERE executive_id = ?');
$assignedCount->execute([$eid]);

$appPending = $pdo->prepare("SELECT COUNT(*) FROM recruitment_applications WHERE assigned_executive_id = ? AND status IN ('pending','under_review','corrections_needed')");
$appPending->execute([$eid]);

$ticketOpen = $pdo->prepare("SELECT COUNT(*) FROM support_tickets WHERE assigned_executive_id = ? AND status != 'resolved'");
$ticketOpen->execute([$eid]);

$students = $pdo->prepare(
    'SELECT u.id, u.full_name, u.email, u.phone, u.selected_track_slug, ea.assigned_at, ea.notes
     FROM executive_assignments ea
     JOIN users u ON u.id = ea.student_id
     WHERE ea.executive_id = ?
     ORDER BY ea.assigned_at DESC'
);
$students->execute([$eid]);

sb_json([
    'user' => $user,
    'counts' => [
        'assigned_students' => (int)$assignedCount->fetchColumn(),
        'open_applications' => (int)$appPending->fetchColumn(),
        'open_tickets'      => (int)$ticketOpen->fetchColumn(),
    ],
    'students' => $students->fetchAll(),
]);
