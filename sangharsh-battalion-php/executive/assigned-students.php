<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/auth-check.php';
$roleUser = sb_require_page_role(['executive']);
$pdo = sb_db();
$stmt = $pdo->prepare(
    'SELECT u.id, u.full_name, u.email, u.phone, u.selected_track_slug, ea.notes, ea.assigned_at
     FROM executive_assignments ea
     JOIN users u ON u.id = ea.student_id
     WHERE ea.executive_id = ?
     ORDER BY ea.assigned_at DESC'
);
$stmt->execute([(int)$roleUser['id']]);
$students = $stmt->fetchAll();

$pageTitle = 'Assigned Students';
$activeNav = 'students';
require_once __DIR__ . '/_nav.php';
require_once __DIR__ . '/../includes/header.php';
?>
<section class="sb-panel">
  <div class="sb-panel-head"><h2>My Assigned Aspirants (Strict Scope)</h2></div>
  <div class="sb-table-wrap">
    <table class="sb-table">
      <thead><tr><th>Student</th><th>Contact</th><th>Track</th><th>Officer Note</th><th>Action</th></tr></thead>
      <tbody>
        <?php if (!$students): ?>
          <tr><td colspan="5" class="sb-empty-state">No students assigned yet. Contact an Administrator to assign aspirants to your executive account.</td></tr>
        <?php else: foreach ($students as $s): ?>
          <tr>
            <td><strong><?= sb_e($s['full_name']) ?></strong></td>
            <td><?= sb_e($s['email']) ?><?php if (!empty($s['phone'])): ?><br /><span style="font-size:0.8rem;color:#54574d;"><?= sb_e($s['phone']) ?></span><?php endif; ?></td>
            <td><span class="sb-status-chip"><?= sb_e($s['selected_track_slug']) ?></span></td>
            <td><?= sb_e($s['notes'] ?: '—') ?></td>
            <td><a class="sb-btn sb-btn-dark sb-btn-sm" href="student-details.php?id=<?= (int)$s['id'] ?>">View Details</a></td>
          </tr>
        <?php endforeach; endif; ?>
      </tbody>
    </table>
  </div>
</section>
<?php require_once __DIR__ . '/../includes/footer.php'; ?>
