<?php
declare(strict_types=1);
require_once __DIR__ . '/../../includes/auth-check.php';

$user = sb_require_api_role(['executive']);
$pdo  = sb_db();
$eid  = (int)$user['id'];

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $apps = $pdo->prepare(
        'SELECT ra.id, ra.student_id, u.full_name AS student_name, u.email AS student_email,
                ra.category_name, ra.trade_preference, ra.cycle_label, ra.document_path,
                ra.status, ra.executive_notes, ra.updated_at
         FROM recruitment_applications ra
         JOIN users u ON u.id = ra.student_id
         WHERE ra.assigned_executive_id = ?
         ORDER BY ra.updated_at DESC'
    );
    $apps->execute([$eid]);

    $tickets = $pdo->prepare(
        'SELECT st.id, st.user_id AS student_id, u.full_name AS student_name, st.subject, st.category, st.message, st.reply, st.status, st.updated_at
         FROM support_tickets st
         JOIN users u ON u.id = st.user_id
         WHERE st.assigned_executive_id = ?
         ORDER BY st.updated_at DESC'
    );
    $tickets->execute([$eid]);

    sb_json(['applications' => $apps->fetchAll(), 'tickets' => $tickets->fetchAll()]);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!sb_verify_csrf(sb_request_csrf())) {
        sb_json(['error' => 'Invalid security token.'], 403);
    }
    $in = sb_read_json_input() ?: $_POST;
    $entity = (string)($in['entity'] ?? 'application');

    if ($entity === 'ticket') {
        $tid    = (int)($in['id'] ?? 0);
        $reply  = trim((string)($in['reply'] ?? ''));
        $status = (string)($in['status'] ?? 'in_progress');
        if (!in_array($status, ['open', 'in_progress', 'resolved'], true)) {
            $status = 'in_progress';
        }
        $upd = $pdo->prepare('UPDATE support_tickets SET reply = ?, status = ? WHERE id = ? AND assigned_executive_id = ?');
        $upd->execute([$reply, $status, $tid, $eid]);
        if ($upd->rowCount() === 0) {
            sb_json(['error' => 'Ticket not found or not assigned to you.'], 404);
        }
        sb_audit('executive.ticket_reply', 'ticket:' . $tid, 'status=' . $status);
        sb_json(['ok' => true]);
    }

    $appId  = (int)($in['id'] ?? 0);
    $status = (string)($in['status'] ?? 'under_review');
    $notes  = trim((string)($in['executive_notes'] ?? ''));
    $allowed = ['pending', 'under_review', 'corrections_needed', 'submitted', 'completed'];
    if (!in_array($status, $allowed, true)) {
        sb_json(['error' => 'Invalid application status.'], 422);
    }

    $upd = $pdo->prepare('UPDATE recruitment_applications SET status = ?, executive_notes = ? WHERE id = ? AND assigned_executive_id = ?');
    $upd->execute([$status, $notes, $appId, $eid]);
    if ($upd->rowCount() === 0) {
        sb_json(['error' => 'Application not found or not assigned to you.'], 404);
    }
    sb_audit('executive.app_update', 'application:' . $appId, 'status=' . $status);
    sb_json(['ok' => true]);
}

sb_json(['error' => 'Method not allowed.'], 405);
