<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/auth-check.php';
$roleUser = sb_require_page_role(['admin']);
$pageTitle = 'Admin Command Overview';
$activeNav = 'dashboard';
require_once __DIR__ . '/_nav.php';
require_once __DIR__ . '/../includes/header.php';
?>
<section class="sb-kpi-grid">
  <article class="sb-card sb-kpi-card"><div class="sb-kpi-label">Total Users</div><div class="sb-kpi-val" id="adUsers">—</div></article>
  <article class="sb-card sb-kpi-card"><div class="sb-kpi-label">Students / Execs</div><div class="sb-kpi-val" id="adRoles">—</div></article>
  <article class="sb-card sb-kpi-card"><div class="sb-kpi-label">Mocks / Questions</div><div class="sb-kpi-val" id="adExams">—</div></article>
  <article class="sb-card sb-kpi-card"><div class="sb-kpi-label">Open Founder Q&amp;A</div><div class="sb-kpi-val" id="adFounderQ">—</div></article>
</section>

<section class="sb-grid-2">
  <div class="sb-panel">
    <div class="sb-panel-head"><h2>Platform Controls</h2></div>
    <div class="sb-grid-2" style="gap:0.75rem;">
      <a class="sb-btn sb-btn-dark" href="users.php">Manage Roles</a>
      <a class="sb-btn sb-btn-gold" href="founder.php">Founder DP &amp; Q&amp;A</a>
      <a class="sb-btn sb-btn-outline-dark" href="lms.php">LMS Resources</a>
      <a class="sb-btn sb-btn-outline-dark" href="mock-exams.php">Mock Exams</a>
      <a class="sb-btn sb-btn-outline-dark" href="call-letters.php">Call Letters &amp; Subs</a>
      <a class="sb-btn sb-btn-outline-dark" href="media.php">Media Library</a>
    </div>
  </div>
  <div class="sb-panel">
    <div class="sb-panel-head"><h2>Recent Audit Activity</h2><a href="audit-logs.php" class="sb-btn sb-btn-outline-dark sb-btn-sm">Full Log</a></div>
    <div id="adAuditPreview"><p class="sb-empty-state">Loading…</p></div>
  </div>
</section>

<script>
document.addEventListener('DOMContentLoaded', async function () {
  try {
    const data = await window.sbApi('../api/admin/overview.php');
    document.getElementById('adUsers').textContent = data.counts.total_users;
    document.getElementById('adRoles').textContent = data.counts.students + ' / ' + data.counts.executives;
    document.getElementById('adExams').textContent = data.counts.mock_exams + ' / ' + data.counts.questions;
    document.getElementById('adFounderQ').textContent = data.counts.founder_pending;
    const wrap = document.getElementById('adAuditPreview');
    wrap.innerHTML = !data.recent_audit.length
      ? '<p class="sb-empty-state">No audit logs recorded yet.</p>'
      : data.recent_audit.slice(0, 6).map(function (a) {
          return '<div style="padding:0.55rem 0;border-bottom:1px solid #ece8de;font-size:0.84rem;">'
            + '<strong>' + window.sbEscapeHtml(a.action) + '</strong> &middot; ' + window.sbEscapeHtml(a.target)
            + '<div style="color:#54574d;font-size:0.76rem;">' + window.sbEscapeHtml(a.actor_email) + ' &middot; ' + window.sbEscapeHtml(a.created_at) + '</div></div>';
        }).join('');
  } catch (err) { window.sbToast(err.message, true); }
});
</script>
<?php require_once __DIR__ . '/../includes/footer.php'; ?>
