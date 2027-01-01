<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/auth-check.php';
$roleUser = sb_require_page_role(['executive']);
$pdo = sb_db();
$studentId = (int)($_GET['id'] ?? 0);

// Strictly verify assignment ownership server-side
$check = $pdo->prepare(
    'SELECT u.id, u.full_name, u.email, u.phone, u.selected_track_slug,
            sp.dob, sp.state_name, sp.education_level, sp.height_cm, sp.target_exam, sp.bio,
            ea.notes AS assignment_notes, ea.assigned_at
     FROM executive_assignments ea
     JOIN users u ON u.id = ea.student_id
     LEFT JOIN student_profiles sp ON sp.user_id = u.id
     WHERE ea.executive_id = ? AND ea.student_id = ? LIMIT 1'
);
$check->execute([(int)$roleUser['id'], $studentId]);
$student = $check->fetch();

if (!$student) {
    http_response_code(403);
    $pageTitle = 'Student Access Restricted';
    $activeNav = 'students';
    require_once __DIR__ . '/_nav.php';
    require_once __DIR__ . '/../includes/header.php';
    echo '<section class="sb-panel"><h2>Not Assigned</h2><p>This student is not assigned to your executive account.</p><a href="assigned-students.php" class="sb-btn sb-btn-dark">Back to Assigned Students</a></section>';
    require_once __DIR__ . '/../includes/footer.php';
    exit;
}

$apps = $pdo->prepare('SELECT category_name, trade_preference, cycle_label, status, executive_notes, document_path FROM recruitment_applications WHERE student_id = ? ORDER BY created_at DESC');
$apps->execute([$studentId]);
$appRows = $apps->fetchAll();

$exams = $pdo->prepare('SELECT er.score, er.total_marks, er.submitted_at, me.title FROM exam_results er JOIN mock_exams me ON me.id = er.exam_id WHERE er.user_id = ? ORDER BY er.submitted_at DESC LIMIT 10');
$exams->execute([$studentId]);
$examRows = $exams->fetchAll();

$pageTitle = 'Student Details — ' . $student['full_name'];
$activeNav = 'students';
require_once __DIR__ . '/_nav.php';
require_once __DIR__ . '/../includes/header.php';
?>
<section class="sb-grid-2">
  <div class="sb-panel">
    <div class="sb-panel-head"><h2>Aspirant Profile</h2><a href="assigned-students.php" class="sb-btn sb-btn-outline-dark sb-btn-sm">Back</a></div>
    <p><strong>Name:</strong> <?= sb_e($student['full_name']) ?></p>
    <p><strong>Email:</strong> <?= sb_e($student['email']) ?></p>
    <p><strong>Phone:</strong> <?= sb_e($student['phone'] ?: '—') ?></p>
    <p><strong>Track:</strong> <?= sb_e($student['selected_track_slug']) ?></p>
    <p><strong>State / Education:</strong> <?= sb_e(($student['state_name'] ?: '—') . ' / ' . ($student['education_level'] ?: '—')) ?></p>
    <p><strong>Height (cm):</strong> <?= sb_e($student['height_cm'] ?: '—') ?></p>
    <p><strong>Target Exam:</strong> <?= sb_e($student['target_exam'] ?: '—') ?></p>
  </div>
  <div class="sb-panel">
    <div class="sb-panel-head"><h2>Recent Mock Exam Scores</h2></div>
    <?php if (!$examRows): ?>
      <p class="sb-empty-state">No mock exam attempts yet.</p>
    <?php else: foreach ($examRows as $er): ?>
      <div style="display:flex;justify-content:space-between;padding:0.65rem 0;border-bottom:1px solid #ece8de;">
        <span><?= sb_e($er['title']) ?></span>
        <strong><?= sb_e($er['score']) ?> / <?= sb_e($er['total_marks']) ?></strong>
      </div>
    <?php endforeach; endif; ?>
  </div>
</section>

<section class="sb-panel">
  <div class="sb-panel-head"><h2>Recruitment Applications</h2><a href="applications.php" class="sb-btn sb-btn-dark sb-btn-sm">Manage Queue</a></div>
  <div class="sb-table-wrap">
    <table class="sb-table">
      <thead><tr><th>Category</th><th>Cycle</th><th>Status</th><th>Officer Notes</th></tr></thead>
      <tbody>
        <?php if (!$appRows): ?>
          <tr><td colspan="4" class="sb-empty-state">No applications submitted yet.</td></tr>
        <?php else: foreach ($appRows as $ar): ?>
          <tr>
            <td><?= sb_e($ar['category_name']) ?></td>
            <td><?= sb_e($ar['cycle_label']) ?></td>
            <td><span class="sb-status-chip is-gold"><?= sb_e($ar['status']) ?></span></td>
            <td><?= sb_e($ar['executive_notes'] ?: '—') ?></td>
          </tr>
        <?php endforeach; endif; ?>
      </tbody>
    </table>
  </div>
</section>
<?php require_once __DIR__ . '/../includes/footer.php'; ?>
