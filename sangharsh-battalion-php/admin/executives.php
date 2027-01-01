<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/auth-check.php';
$roleUser = sb_require_page_role(['admin']);
$pdo = sb_db();
$rows = $pdo->query(
    'SELECT u.id, u.full_name, u.email, u.status, ep.designation, ep.specialization,
            (SELECT COUNT(*) FROM executive_assignments ea WHERE ea.executive_id = u.id) AS assigned_count
     FROM users u
     LEFT JOIN executive_profiles ep ON ep.user_id = u.id
     WHERE u.role = "executive"
     ORDER BY u.id DESC'
)->fetchAll();

$pageTitle = 'Executive Officers';
$activeNav = 'executives';
require_once __DIR__ . '/_nav.php';
require_once __DIR__ . '/../includes/header.php';
?>
<section class="sb-panel">
  <div class="sb-panel-head"><h2>Guidance Executives (<?= count($rows) ?>)</h2><a href="users.php" class="sb-btn sb-btn-dark sb-btn-sm">Promote / Assign</a></div>
  <div class="sb-table-wrap">
    <table class="sb-table">
      <thead><tr><th>Name</th><th>Email</th><th>Designation</th><th>Assigned Students</th><th>Status</th></tr></thead>
      <tbody>
        <?php if (!$rows): ?>
          <tr><td colspan="5" class="sb-empty-state">No executives yet. Promote any user to the <code>executive</code> role inside Users &amp; Roles.</td></tr>
        <?php else: foreach ($rows as $r): ?>
          <tr>
            <td><strong><?= sb_e($r['full_name']) ?></strong></td>
            <td><?= sb_e($r['email']) ?></td>
            <td><?= sb_e($r['designation'] ?: 'Student Guidance Officer') ?></td>
            <td><strong><?= (int)$r['assigned_count'] ?></strong></td>
            <td><?= sb_e($r['status']) ?></td>
          </tr>
        <?php endforeach; endif; ?>
      </tbody>
    </table>
  </div>
</section>
<?php require_once __DIR__ . '/../includes/footer.php'; ?>
