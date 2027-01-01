<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/auth-check.php';
$roleUser = sb_require_page_role(['admin']);
$pdo = sb_db();
$rows = $pdo->query(
    'SELECT u.id, u.full_name, u.email, u.phone, u.selected_track_slug, u.status,
            sp.state_name, sp.education_level, ex.full_name AS exec_name
     FROM users u
     LEFT JOIN student_profiles sp ON sp.user_id = u.id
     LEFT JOIN executive_assignments ea ON ea.student_id = u.id
     LEFT JOIN users ex ON ex.id = ea.executive_id
     WHERE u.role = "student"
     ORDER BY u.id DESC'
)->fetchAll();

$pageTitle = 'Student Management';
$activeNav = 'students';
require_once __DIR__ . '/_nav.php';
require_once __DIR__ . '/../includes/header.php';
?>
<section class="sb-panel">
  <div class="sb-panel-head"><h2>Registered Aspirants (<?= count($rows) ?>)</h2><a href="users.php" class="sb-btn sb-btn-dark sb-btn-sm">Assign Executives</a></div>
  <div class="sb-table-wrap">
    <table class="sb-table">
      <thead><tr><th>Name</th><th>Email / Phone</th><th>Track</th><th>State / Edu</th><th>Executive</th><th>Status</th></tr></thead>
      <tbody>
        <?php if (!$rows): ?>
          <tr><td colspan="6" class="sb-empty-state">No students registered yet.</td></tr>
        <?php else: foreach ($rows as $r): ?>
          <tr>
            <td><strong><?= sb_e($r['full_name']) ?></strong></td>
            <td><?= sb_e($r['email']) ?><br /><span style="font-size:0.78rem;color:#54574d;"><?= sb_e($r['phone'] ?: '—') ?></span></td>
            <td><span class="sb-status-chip"><?= sb_e($r['selected_track_slug']) ?></span></td>
            <td><?= sb_e(($r['state_name'] ?: '—') . ' / ' . ($r['education_level'] ?: '—')) ?></td>
            <td><?= sb_e($r['exec_name'] ?: 'Unassigned') ?></td>
            <td><?= sb_e($r['status']) ?></td>
          </tr>
        <?php endforeach; endif; ?>
      </tbody>
    </table>
  </div>
</section>
<?php require_once __DIR__ . '/../includes/footer.php'; ?>
