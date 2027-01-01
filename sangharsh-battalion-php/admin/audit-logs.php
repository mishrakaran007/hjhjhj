<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/auth-check.php';
$roleUser = sb_require_page_role(['admin']);
$logs = sb_db()->query('SELECT actor_email, action, target, detail, created_at FROM audit_logs ORDER BY id DESC LIMIT 150')->fetchAll();

$pageTitle = 'System Audit Logs';
$activeNav = 'audit-logs';
require_once __DIR__ . '/_nav.php';
require_once __DIR__ . '/../includes/header.php';
?>
<section class="sb-panel">
  <div class="sb-panel-head"><h2>Security &amp; Action Audit Trail (Latest 150)</h2></div>
  <div class="sb-table-wrap">
    <table class="sb-table">
      <thead><tr><th>Timestamp</th><th>Actor</th><th>Action</th><th>Target</th><th>Detail</th></tr></thead>
      <tbody>
        <?php if (!$logs): ?>
          <tr><td colspan="5" class="sb-empty-state">No audit logs recorded yet.</td></tr>
        <?php else: foreach ($logs as $l): ?>
          <tr>
            <td class="sb-mono" style="font-size:0.78rem;"><?= sb_e($l['created_at']) ?></td>
            <td><?= sb_e($l['actor_email']) ?></td>
            <td><span class="sb-status-chip"><?= sb_e($l['action']) ?></span></td>
            <td><?= sb_e($l['target']) ?></td>
            <td><?= sb_e($l['detail']) ?></td>
          </tr>
        <?php endforeach; endif; ?>
      </tbody>
    </table>
  </div>
</section>
<?php require_once __DIR__ . '/../includes/footer.php'; ?>
