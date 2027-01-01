<?php
declare(strict_types=1);
require_once __DIR__ . '/../../includes/auth-check.php';

$user = sb_require_api_role(['admin']);
$pdo  = sb_db();

$counts = [
    'total_users'     => (int)$pdo->query('SELECT COUNT(*) FROM users')->fetchColumn(),
    'students'        => (int)$pdo->query("SELECT COUNT(*) FROM users WHERE role = 'student'")->fetchColumn(),
    'executives'      => (int)$pdo->query("SELECT COUNT(*) FROM users WHERE role = 'executive'")->fetchColumn(),
    'materials'       => (int)$pdo->query('SELECT COUNT(*) FROM study_materials')->fetchColumn(),
    'mock_exams'      => (int)$pdo->query('SELECT COUNT(*) FROM mock_exams')->fetchColumn(),
    'questions'       => (int)$pdo->query('SELECT COUNT(*) FROM questions')->fetchColumn(),
    'open_tickets'    => (int)$pdo->query("SELECT COUNT(*) FROM support_tickets WHERE status != 'resolved'")->fetchColumn(),
    'founder_pending' => (int)$pdo->query("SELECT COUNT(*) FROM founder_questions WHERE status IN ('pending','in_progress')")->fetchColumn(),
    'call_letters'    => (int)$pdo->query('SELECT COUNT(*) FROM call_letters')->fetchColumn(),
    'active_subs'     => (int)$pdo->query("SELECT COUNT(*) FROM subscriptions WHERE status = 'active'")->fetchColumn(),
];

$audit = $pdo->query('SELECT actor_email, action, target, detail, created_at FROM audit_logs ORDER BY id DESC LIMIT 15')->fetchAll();

sb_json(['user' => $user, 'counts' => $counts, 'recent_audit' => $audit]);
